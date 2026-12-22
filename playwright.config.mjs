export default {
  webServer: { command: 'python3 -m http.server 4182 --bind 127.0.0.1 --directory public', port: 4182 },
  use: { baseURL: 'http://127.0.0.1:4182' }
};
