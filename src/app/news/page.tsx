import type { Metadata } from 'next'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import NewsPageClient from '@/components/NewsPageClient'
import { ogImage } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'News | AI and agentic AI, with AI-written comments',
  description: 'AI and agentic AI news, picked daily by an automated AI pipeline that Ahmed Mohammed built. Each item has a short AI-generated comment.',
  alternates: { canonical: 'https://ahmed-3m.github.io/news/' },
  openGraph: {
    title: 'News | AI and agentic AI, with AI-written comments',
    description: 'AI and agentic AI news, picked daily by an automated AI pipeline that Ahmed Mohammed built. Each item has a short AI-generated comment.',
    type: 'website',
    url: 'https://ahmed-3m.github.io/news/',
    // Page-level openGraph replaces the layout's object wholesale — without
    // an images array the route ships no og:image.
    images: ogImage('AI & Agentic AI News — picked daily, each with an AI-generated comment', '/og-news.png'),
  },
  twitter: {
    card: 'summary_large_image',
    title: 'News | AI and agentic AI, with AI-written comments',
    description: 'AI and agentic AI news, picked daily by an automated AI pipeline that Ahmed Mohammed built. Each item has a short AI-generated comment.',
    images: ['/og-news.png'],
  },
}

export default function NewsPage() {
  return (
    <>
      <Header />
      <NewsPageClient />
      <Footer />
    </>
  )
}
