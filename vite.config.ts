import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Google Analytics 4 (속성: WEON, 스트림: https://weonit.kr)
// 측정 ID는 페이지 소스에 그대로 보이는 공개값이라 비밀로 숨길 필요가 없어요.
const GA_MEASUREMENT_ID = 'G-YTSXR6JDY7';

// 빌드할 때만 모든 화면(input의 html)의 <head>에 GA 태그를 넣어요.
// npm run dev로 띄운 로컬 화면에서는 들어가지 않아서 개발 중 방문이 통계에 섞이지 않아요.
function googleAnalytics(id: string): Plugin {
  return {
    name: 'weon-google-analytics',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'script',
        attrs: { async: true, src: `https://www.googletagmanager.com/gtag/js?id=${id}` },
        injectTo: 'head-prepend',
      },
      {
        tag: 'script',
        children: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}');`,
        injectTo: 'head-prepend',
      },
    ],
  };
}

export default defineConfig({
  plugins: [react(), googleAnalytics(GA_MEASUREMENT_ID)],
  build: { rollupOptions: { input: ['index.html', 'team-project-home/index.html', 'team-project-all/index.html', 'my-tasks/index.html'] } },
});
