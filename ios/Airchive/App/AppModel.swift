import SwiftUI

enum Screen: Equatable { case tickets, make, sim }

/// 화면 사이를 오가는 상태. 티켓 자체는 Store가 가진다
@Observable
final class AppModel {
    let store = Store()
    let sim = SimModel()

    var screen: Screen = .tickets
    /// 캐러셀 가운데에 놓인 티켓
    var carId: String?
    /// 편집 중인 티켓. 발권하기 전에는 목록에 반영하지 않는다
    var draft = Flight()
    var draftIsNew = true
    var draftOriginal = Flight()
    /// 발권, 삭제, 원상복구 같은 애니메이션이 도는 동안에는 다른 조작을 받지 않는다
    var busy = false
    var confirm: ConfirmRequest?
    /// 발권구에서 나오는 중인 티켓
    var printing: String?
    /// 화면에서 잠깐 감춰 둘 티켓(다른 층에서 대신 그리는 동안)
    var hidden: Set<String> = []
    /// 캐러셀 가운데 카드가 놓인 자리(화면 좌표)
    var centerFrame: CGRect = .zero
    /// 원상복구(자라나기)와 비행 완료(베어 먹기)가 진행 중인 티켓
    var regrowing: String?
    var biting: String?

    init() {
        carId = store.flights.first?.id
        sim.app = self
    }

    var centerFlight: Flight? { store.flight(carId) }

    func ask(_ r: ConfirmRequest) { confirm = r }

    func go(_ s: Screen) {
        withAnimation(Bezier.out.animation(0.42)) { screen = s }
    }

    // MARK: 편집

    func newTicket() {
        guard store.flights.count < Store.maxTickets else {
            ask(ConfirmRequest(title: "티켓은 \(Store.maxTickets)장까지 만들 수 있습니다", text: "새로 만들려면 가지고 있는 티켓을 먼저 삭제해 주세요.", cancel: nil))
            return
        }
        draft = Flight()
        draftOriginal = draft
        draftIsNew = true
        go(.make)
    }

    func edit(_ id: String) {
        guard let f = store.flight(id), !f.kept else { return }
        draft = f
        draftOriginal = f
        draftIsNew = false
        go(.make)
    }

    func closeEditor() {
        guard draft != draftOriginal else { go(.tickets); return }
        ask(ConfirmRequest(title: "변경한 내용을 버릴까요?", text: "발권하지 않은 내용은 사라집니다.", ok: "버리기", danger: true) { [weak self] in self?.go(.tickets) })
    }

    /// 발권하면 내 티켓으로 돌아와, 완성된 티켓이 발권구에서 인쇄되어 나온다
    func issue() {
        guard TimeCalc.ready(draft) else { return }
        let id = draft.id
        store.issue(draft)
        store.listMode = .carousel
        carId = id
        hidden.insert(id)
        busy = true
        screen = .tickets
        printing = id
    }

    func printed() {
        if let id = printing { hidden.remove(id) }
        printing = nil
        busy = false
    }

    // MARK: 삭제

    func confirmDelete(_ f: Flight, then: @escaping () -> Void) {
        ask(ConfirmRequest(title: "\(f.routeText) 티켓을 삭제할까요?", text: "삭제하면 되돌릴 수 없습니다.", ok: "삭제", danger: true, action: then))
    }

    /// 목록에서 빼고, 가운데 카드를 옆 카드로 옮긴다
    func drop(_ id: String) {
        let i = store.flights.firstIndex { $0.id == id } ?? 0
        if sim.flightId == id { sim.unload() }
        withAnimation(Bezier(0.45, 0, 0.2, 1).animation(0.8)) {
            store.remove(id)
            if carId == id || carId == nil { carId = store.flights.indices.contains(i) ? store.flights[i].id : store.flights.last?.id }
        }
        // 목록에서 빠져나가는 동안에도 감춰 둔다
        DispatchQueue.main.asyncAfter(deadline: .now() + 1) { [weak self] in self?.hidden.remove(id) }
    }

    // MARK: 체크인

    func checkIn() {
        guard let f = centerFlight, !busy, TimeCalc.ready(f), !f.kept else { return }
        sim.load(f)
        go(.sim)
    }
}
