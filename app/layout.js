import './globals.css';
import MotionProvider from '../components/MotionProvider.js';
import 'bootstrap-icons/font/bootstrap-icons.css';
export const metadata={title:'Travel Dev · Paket & HPP',description:'Workspace internal untuk menyusun paket travel, golf, dan perhitungan HPP.'};
export default function RootLayout({children}){return <html lang="id"><body><MotionProvider>{children}</MotionProvider></body></html>;}
