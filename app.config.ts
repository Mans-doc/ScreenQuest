// The repository root hosts Next.js. Expo must load mobile/package.json and its SDK versions.
export default function rootExpoConfig(): never {
  throw new Error(
    'ScreenQuest: Expo запущен из папки сервера. Остановите его (Ctrl+C) и выполните npm run mobile из корня, либо cd mobile и npx expo start --dev-client --clear. Мобильная точка входа: mobile/index.ts.',
  );
}
