import Link from 'next/link'
import { db } from '@/lib/db'
import type { Metadata } from 'next'
import type { BlogPost } from '@/types'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Blog' }

export default async function BlogPage() {
  const { data } = await db
    .from('blog_posts')
    .select('id, title, slug, excerpt, created_at')
    .eq('published', true)
    .order('created_at', { ascending: false })

  const posts = (data ?? []) as unknown as BlogPost[]

  return (
    <div className="px-6 py-16 max-w-3xl mx-auto">
      <h1 className="text-4xl font-bold mb-10">Blog</h1>
      {posts.length === 0 ? (
        <p className="text-white/50">No posts yet — check back soon.</p>
      ) : (
        <div className="space-y-8">
          {posts.map(post => (
            <article key={post.id}>
              <Link href={`/blog/${post.slug}`} className="group block">
                <p className="text-xs text-indigo-400 uppercase tracking-widest mb-2">
                  {new Date(post.created_at).toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
                <h2 className="text-xl font-semibold group-hover:text-indigo-300 transition-colors mb-2">{post.title}</h2>
                <p className="text-white/60 leading-relaxed">{post.excerpt}</p>
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
