import SwiftUI

/// 화면 셋(내 티켓, 편집, 시뮬레이터)과 그 위에 늘 떠 있는 아래 버튼 줄
struct RootView: View {
    @Environment(AppModel.self) private var app

    var body: some View {
        let night = app.screen == .sim && app.store.lightsOff
        ZStack {
            (night ? Color(hex: 0x0E0F14) : Color.appBg).ignoresSafeArea()
                .animation(.easeInOut(duration: 0.9), value: night)
            Group {
                switch app.screen {
                case .tickets: TicketsView().transition(.opacity.combined(with: .scale(scale: 0.97)))
                case .make: EditorView().transition(.opacity.combined(with: .offset(y: 24)))
                case .sim: SimView().transition(.opacity)
                }
            }
            DockView()
                .frame(maxHeight: .infinity, alignment: .bottom)
                .ignoresSafeArea(.keyboard)
            TossHost().ignoresSafeArea().allowsHitTesting(false)
            if let id = app.printing, let f = app.store.flight(id) {
                PrintOverlay(flight: f) { app.printed() }
                    .ignoresSafeArea()
            }
            if let r = app.confirm {
                ConfirmOverlay(request: r) { yes in
                    app.confirm = nil
                    if yes { r.action() }
                }
                .zIndex(10)
            }
        }
        .animation(.easeOut(duration: 0.18), value: app.confirm?.id)
        // 불을 끄면 상태 막대의 글자도 밝아진다
        .preferredColorScheme(night ? .dark : .light)
    }
}

// MARK: 아래 버튼 줄

/// 왼쪽 60, 가운데 200x60, 오른쪽 60. 칸은 늘 자리를 지키고 안의 버튼만 바뀐다
struct DockView: View {
    @Environment(AppModel.self) private var app
    @State private var diceTurn = 0.0

    private var store: Store { app.store }
    private var sim: SimModel { app.sim }
    private var dark: Bool { app.screen == .sim && store.lightsOff }

    var body: some View {
        HStack(spacing: 12) {
            left.frame(width: 60, height: 60)
            if app.screen == .tickets { Spacer(minLength: 0) }
            main.frame(width: 200, height: 60)
            if app.screen == .tickets { Spacer(minLength: 0) }
            right.frame(width: 60, height: 60)
        }
        .padding(.horizontal, 20)
        .padding(.bottom, 10)
        .disabled(app.busy)
    }

    @ViewBuilder
    private var left: some View {
        switch app.screen {
        case .tickets:
            fab(store.listMode == .grid ? .cards : .grid) {
                withAnimation(Bezier.out.animation(0.42)) { store.listMode = store.listMode == .grid ? .carousel : .grid }
            }
            .away(store.flights.isEmpty)
        case .make:
            if app.draftIsNew {
                Button {
                    Haptics.tap()
                    withAnimation(Bezier.pop.animation(0.42)) { diceTurn += 180 }
                    var f = app.draft
                    Store.randomize(&f)
                    app.draft = f
                } label: {
                    AppIcon.dice.view(22).foregroundStyle(Color.ink).rotationEffect(.degrees(diceTurn)).glassCircle()
                }
                .buttonStyle(PressStyle(scale: 0.92))
            } else {
                Button {
                    let f = app.draftOriginal
                    app.confirmDelete(f) {
                        app.go(.tickets)
                        app.drop(f.id)
                    }
                } label: {
                    AppIcon.trash.view(20).foregroundStyle(Color.danger).glassCircle()
                }
                .buttonStyle(PressStyle(scale: 0.92))
            }
        case .sim:
            fab(.back) { exitSim() }
                .away(sim.stage == .ready || sim.playing)
        }
    }

    @ViewBuilder
    private var main: some View {
        switch app.screen {
        case .tickets:
            if store.flights.isEmpty {
                big("새 티켓 만들기", bg: .ink, fg: .white) { app.newTicket() }
            } else if store.listMode == .grid {
                big("모두 뒤집기", bg: .field, fg: .ink) { flipAll() }
            } else {
                let f = app.centerFlight, ok = f.map { TimeCalc.ready($0) } ?? false, kept = f?.kept ?? false
                let theme = f.map { TicketTheme.of($0.color) }
                big("체크인", bg: theme.map { Color(uiColor: $0.card) } ?? .ink, fg: theme.map { Color(uiColor: $0.text) } ?? .white) { app.checkIn() }
                    .disabled(!ok)
                    .away(kept)
            }
        case .make:
            let ok = TimeCalc.ready(app.draft)
            big("발권", bg: .ink, fg: .white) { app.issue() }
                .opacity(ok ? 1 : 0.35)
                .disabled(!ok)
        case .sim:
            if sim.stage == .ready {
                big("뒤로", icon: .back, bg: dark ? Color(hex: 0xF1F2F5) : .ink, fg: dark ? .ink : .white) { app.go(.tickets); sim.unload() }
            } else if sim.arrived {
                big("보관하기", bg: dark ? Color(hex: 0xF1F2F5) : .ink, fg: dark ? .ink : .white) { keep() }
            } else {
                big(sim.playing ? "일시정지" : "계속", icon: sim.playing ? .pause : .play, bg: dark ? Color(hex: 0xF1F2F5) : .ink, fg: dark ? .ink : .white) {
                    sim.togglePlay()
                }
            }
        }
    }

    @ViewBuilder
    private var right: some View {
        switch app.screen {
        case .tickets:
            fab(.plus) { app.newTicket() }.away(store.flights.isEmpty)
        case .make:
            fab(.close) { app.closeEditor() }
        case .sim:
            fab(.reset) { withAnimation(Bezier.out.animation(0.4)) { sim.reset() } }
                .away(sim.stage == .ready || sim.playing)
        }
    }

    private func fab(_ icon: AppIcon, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            icon.view(21).foregroundStyle(dark ? Color(hex: 0xE6E8EE) : Color.ink).glassCircle(dark: dark)
        }
        .buttonStyle(PressStyle(scale: 0.92))
    }

    private func big(_ title: String, icon: AppIcon? = nil, bg: Color, fg: Color, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack(spacing: 8) {
                if let icon { icon.view(18).foregroundStyle(fg) }
                Text(title).ui(17, 22, .semibold, fg).lineLimit(1)
            }
            .frame(width: 200, height: 60)
            .background(Capsule().fill(bg))
            .shadow(color: Color(hex: 0x0F1115, alpha: 0.22), radius: 15, y: 10)
            .contentShape(Capsule())
            .animation(.easeInOut(duration: 0.35), value: bg)
        }
        .buttonStyle(PressStyle())
    }

    /// 앞뒤가 섞여 있으면 먼저 모두 뒷면으로 맞추고, 다 같은 면이면 다 같이 뒤집는다. 왼쪽 위부터 차례로 조금씩 늦게 돈다
    private func flipAll() {
        let all = store.flights
        let toBack = !all.allSatisfy { store.flips[$0.id] != nil }
        for (i, f) in all.filter({ (store.flips[$0.id] != nil) != toBack }).enumerated() {
            withAnimation(flipCurve.animation(0.62).delay(Double(i) * 0.045)) {
                store.flips[f.id] = toBack ? (Bool.random() ? 180 : -180) : nil
            }
        }
    }

    /// 비행 중에 나가면 진행이 사라지므로 한 번 묻는다
    private func exitSim() {
        let leave = { app.go(.tickets); sim.unload() }
        if sim.stage == .fly && !sim.arrived {
            app.ask(ConfirmRequest(title: "비행을 그만둘까요?", text: "지금까지의 진행은 사라지고 티켓은 온전한 채로 남습니다.", ok: "나가기", action: leave))
        } else {
            leave()
        }
    }

    /// 도착한 뒤 보관하면 남은 위 조각만 내 티켓에 남는다
    private func keep() {
        guard let id = sim.flightId else { return }
        store.flips[id] = nil
        store.update(id) { $0.kept = true }
        app.carId = id
        store.listMode = .carousel
        app.go(.tickets)
        sim.unload()
    }
}

private extension View {
    /// 자리는 지킨 채 버튼만 물러난다
    func away(_ gone: Bool) -> some View {
        self.opacity(gone ? 0 : 1)
            .scaleEffect(gone ? 0.8 : 1)
            .allowsHitTesting(!gone)
            .animation(Bezier(0.3, 1.4, 0.5, 1).animation(0.3), value: gone)
    }
}

// MARK: 발권

/// 발권구가 넓어지고, 완성된 티켓이 인쇄되어 나온 뒤 제자리로 내려앉는다
struct PrintOverlay: View {
    @Environment(AppModel.self) private var app
    let flight: Flight
    let done: () -> Void
    @State private var open = false
    @State private var out = 0.0
    @State private var placed = false

    var body: some View {
        GeometryReader { geo in
            let target = app.centerFrame.width > 0 ? app.centerFrame
                : CGRect(x: (geo.size.width - TicketRenderer.W) / 2, y: 190, width: TicketRenderer.W, height: TicketRenderer.H)
            let w = target.width, h = target.height, slotY: CGFloat = 30
            // 종이는 발권구 아래로만 보인다
            let y = placed ? target.minY : slotY - h + (h * 0.62) * out
            ZStack(alignment: .topLeading) {
                Image(uiImage: TicketRenderer.image(flight, .front))
                    .resizable()
                    .frame(width: w, height: h)
                    .shadow(color: Color(hex: 0x0F1115, alpha: 0.18), radius: 18, y: 12)
                    .offset(x: target.minX, y: y)
                    .mask(alignment: .top) {
                        Rectangle().padding(.top, slotY).padding(.horizontal, -40).padding(.bottom, -80)
                    }
                Capsule()
                    .fill(Color.black)
                    .frame(width: open ? min(372, geo.size.width - 16) : 126, height: 37)
                    .position(x: geo.size.width / 2, y: slotY)
            }
        }
        .task {
            withAnimation(Bezier.out.animation(0.32)) { open = true }
            try? await Task.sleep(for: .seconds(0.34))
            Haptics.tap(.soft)
            withAnimation(Bezier(0.25, 0.8, 0.3, 1).animation(1.3)) { out = 1 }
            try? await Task.sleep(for: .seconds(1.3 + 0.38))
            withAnimation(Bezier(0.3, 1.15, 0.4, 1).animation(0.62)) { placed = true }
            try? await Task.sleep(for: .seconds(0.3))
            withAnimation(Bezier.out.animation(0.32)) { open = false }
            try? await Task.sleep(for: .seconds(0.36))
            done()
        }
    }
}
