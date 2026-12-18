import type { Metadata, Viewport } from 'next';
import './globals.css';
import './auth.css';
import { Pwa } from '@/components/pwa';
export const metadata:Metadata={title:'ScreenQuest · Little wins, big adventures',description:'Turn everyday learning into healthier screen habits. Your family’s quest starts here.',manifest:'/manifest.webmanifest',appleWebApp:{capable:true,title:'ScreenQuest',statusBarStyle:'default'},icons:{icon:'/icon.svg'}};
export const viewport:Viewport={width:'device-width',initialScale:1,themeColor:'#2563EB'};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="ru"><body>{children}<Pwa/></body></html>}
