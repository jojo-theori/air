# Airchive

항공권을 만들어 꾸미고, 절취선을 뜯어 비행을 따라가 보는 웹 앱. https://air.umjo.me

빌드 없이 정적 파일 그대로 열린다. `index.html` 을 열거나 `python3 -m http.server` 로 띄운다.

배포 (Cloudflare Workers 정적 자산):

```bash
npx wrangler deploy
```
