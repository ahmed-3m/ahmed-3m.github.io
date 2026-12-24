import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import BlogPostClient from '@/components/BlogPostClient'
import { getRelatedCaseStudies } from '@/lib/related-content'
import { getBlogPost } from '@/lib/blog-posts'
import { getAllBlogPostsMeta, getBlogPostMeta } from '@/lib/blog-posts-meta'

interface BlogPostPageProps {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  return getAllBlogPostsMeta('en').map((post) => ({ slug: post.slug }))
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params
  const post = getBlogPostMeta(slug, 'en')

  if (!post) {
    return { title: 'Post Not Found' }
  }

  return {
    title: post.title,
    description: post.excerpt,
    keywords: post.tags,
    authors: [{ name: 'Ahmed Mohammed' }],
    alternates: { canonical: `https://ahmed-3m.github.io/blog/${post.slug}/` },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: 'article',
      publishedTime: post.date,
      modifiedTime: post.lastModified ?? post.date,
      authors: ['Ahmed Mohammed'],
      tags: post.tags,
      url: `https://ahmed-3m.github.io/blog/${post.slug}/`,
      images: [
        {
          url: post.ogImage ?? '/og-image.png',
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt,
      images: [post.ogImage ?? '/og-image.png'],
    },
    // Highwire Press tags — Google Scholar's documented inclusion path for
    // site-hosted papers. Only present on posts that carry formal citations.
    ...(post.citation && {
      other: {
        citation_title: post.citation.title,
        citation_author: 'Mohammed, Ahmed',
        citation_date: post.citation.date,
        citation_pdf_url: post.citation.pdfUrl,
        citation_language: 'en',
        citation_keywords: post.tags.join('; '),
      },
    }),
  }
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params
  if (!getBlogPost(slug, 'en')) {
    notFound()
  }

  return (
    <>
      <Header />
      <BlogPostClient slug={slug} relatedCaseStudies={getRelatedCaseStudies(slug)} />
      <Footer />
    </>
  )
}
