import { db } from '@/lib/db'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const { data } = await db.from('blog_posts').select('title, excerpt').eq('slug', slug).single()
  if (!data) return {}
  return { title: data.title, description: data.excerpt }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  const { data: post } = await db
    .from('blog_posts')
    .select('*')
    .eq('slug', slug)
    .eq('published', true)
    .single()

  if (!post) notFound()

  return (
    <article className="px-6 py-16 max-w-3xl mx-auto">
      <p className="text-xs text-indigo-400 uppercase tracking-widest mb-4">
        {new Date(post.created_at).toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' })}
      </p>
      <h1 className="text-4xl font-bold mb-4">{post.title}</h1>
      <p className="text-white/60 text-lg mb-10">{post.excerpt}</p>
      <div
        className="prose prose-invert prose-lg max-w-none"
        dangerouslySetInnerHTML={{ __html: post.content.replace(/\n/g, '<br/>') }}
      />
    </article>
  )
}
