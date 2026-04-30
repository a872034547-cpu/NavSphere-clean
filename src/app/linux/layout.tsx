import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Linux.do 专属目录',
  description: 'Linux.do 社区专属资源目录',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
}

export default function LinuxLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
