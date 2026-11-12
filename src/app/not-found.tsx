import Link from 'next/link';
export default function NotFound(){return <main className="empty"><h1>Страница недоступна</h1><p>Проверьте ссылку и убедитесь, что вы вошли в свой аккаунт.</p><Link href="/" className="button green">На главную</Link></main>}
