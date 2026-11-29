import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Google Analytics 4 (속성: WEON, 스트림: https://weonit.kr)
// 측정 ID는 페이지 소스에 그대로 보이는 공개값이라 비밀로 숨길 필요가 없어요.
const GA_MEASUREMENT_ID = 'G-YTSXR6JDY7';

// 빌드할 때 모든 화면(input의 html)의 <head>에 GA 태그를 넣어요. (npm run dev에는 안 넣어요)
// 단, 실제로 보내는 건 weonit.kr의 화면에서 열었을 때만이에요.
// Storybook도 이 설정으로 빌드돼서, 가리지 않으면 Chromatic 스냅샷(미국 서버의 브라우저 수백 개)이
// 방문자로 잡혀요. vite preview(localhost) · weonit.kr/storybook/ 도 마찬가지로 빼요.
function googleAnalytics(id: string): Plugin {
  return {
    name: 'weon-google-analytics',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'script',
        children:
          `if(location.hostname==='weonit.kr'&&!location.pathname.startsWith('/storybook')){` +
          `var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=${id}';document.head.appendChild(s);` +
          `window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments);};gtag('js',new Date());gtag('config','${id}');}`,
        injectTo: 'head-prepend',
      },
    ],
  };
}

export default defineConfig({
  plugins: [react(), googleAnalytics(GA_MEASUREMENT_ID)],
  build: { rollupOptions: { input: ['index.html', 'team-project-home/index.html', 'team-project-all/index.html', 'my-tasks/index.html', 'notifications/index.html', 'settings/index.html', 'task/index.html'] } },
});
