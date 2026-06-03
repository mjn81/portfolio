"use client"

import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { GlowingEffect } from "@/components/ui/glowing-effect"
import { ArrowRight, Calendar, Clock } from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { useState, useEffect } from "react"
import { Skeleton } from "@/components/ui/skeleton"

interface BlogPost {
  id: string
  title: string
  excerpt: string | null
  image: string | null
  slug: string
  tags: string[]
  published_at: string | null
  read_time: string | null
}

const BlogSection = () => {
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchLatestPosts = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await fetch("/api/posts?limit=3&status=published&sort=published_at&order=desc")
        if (!response.ok) {
          throw new Error("Failed to fetch posts")
        }
        const data = await response.json()
        setPosts(data.data || [])
      } catch (err: any) {
        console.error("Error fetching latest posts:", err)
        setError(err.message || "Could not load articles.")
      } finally {
        setIsLoading(false)
      }
    }

    fetchLatestPosts()
  }, [])

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return null
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    } catch (e) {
      return "Invalid Date"
    }
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: "easeOut" },
    },
  }

  return (
    <section className="py-24 bg-transparent relative overflow-hidden">
      {/* Subtle gradient background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-surface/20 to-background pointer-events-none" />
      {/* Accent glow */}
      <div className="absolute top-1/2 left-0 w-80 h-80 bg-accent/3 rounded-full blur-3xl pointer-events-none" />

      <div className="container mx-auto px-4 relative z-10">
        
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <span className="section-label">My Thoughts</span>
          <h2 className="text-4xl md:text-5xl font-display font-bold tracking-tight mt-3 text-foreground">
            Latest Articles
          </h2>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 min-h-[350px]"
        >
          {/* Loading Skeletons */}
          {isLoading &&
            Array(3)
              .fill(0)
              .map((_, index) => (
                <motion.div key={`skel-${index}`} variants={itemVariants} className="h-full flex">
                  <div className="bg-card/45 border border-border/80 rounded-xl overflow-hidden h-full w-full flex flex-col p-5">
                    <Skeleton className="h-44 w-full rounded-lg mb-4" />
                    <div className="flex justify-between mb-3">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-4 w-12" />
                    </div>
                    <Skeleton className="h-6 w-full mb-2" />
                    <Skeleton className="h-4 w-3/4 mb-4" />
                    <div className="flex gap-1.5 pt-2">
                      <Skeleton className="h-5 w-12" />
                      <Skeleton className="h-5 w-14" />
                    </div>
                  </div>
                </motion.div>
              ))}

          {/* Error State */}
          {!isLoading && error && (
            <motion.div variants={itemVariants} className="col-span-full text-center py-10">
              <p className="text-sm font-code text-destructive">Error loading articles: {error}</p>
            </motion.div>
          )}

          {/* No Posts State */}
          {!isLoading && !error && posts.length === 0 && (
            <motion.div variants={itemVariants} className="col-span-full text-center py-10">
              <p className="text-sm font-code text-muted-foreground">No articles published yet. Check back soon!</p>
            </motion.div>
          )}

          {/* Display Posts */}
          {!isLoading &&
            !error &&
            posts.map((post) => {
              const formattedDate = formatDate(post.published_at)
              return (
                <motion.div key={post.id} variants={itemVariants} className="h-full flex">
                  <Link href={`/blog/${post.slug}`} className="block h-full w-full group">
                    <GlowingEffect
                      glow={true}
                      variant="white"
                      spread={80}
                      blur={20}
                      borderWidth={1.5}
                      className="h-full overflow-hidden"
                    >
                      
                      {/* Image container */}
                      <div className="relative h-44 md:h-48 overflow-hidden border-b border-border/30">
                        <Image
                          src={post.image || "/placeholder.svg"}
                          alt={post.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-102"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-background/30 to-transparent" />
                      </div>

                      {/* Content panel */}
                      <div className="p-5 flex flex-col flex-grow">
                        <div className="flex items-center justify-between text-xs font-code text-muted-foreground mb-3">
                          {formattedDate && (
                            <span className="flex items-center gap-1.5 font-medium">
                              <Calendar className="h-3.5 w-3.5" />
                              {formattedDate}
                            </span>
                          )}
                          <span className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" />
                            {post.read_time || "-"}
                          </span>
                        </div>

                        <h3 className="text-lg font-display font-bold text-foreground mb-2 line-clamp-2 transition-colors group-hover:text-primary">
                          {post.title}
                        </h3>

                        <p className="text-xs text-muted-foreground leading-relaxed mb-4 line-clamp-2">
                          {post.excerpt}
                        </p>

                        {/* Tags */}
                        <div className="flex flex-wrap gap-1.5 mb-5 mt-auto">
                          {post.tags?.slice(0, 2).map((tag, tagIndex) => (
                            <span
                              key={tagIndex}
                              className="px-2 py-0.5 border border-primary/8 bg-primary/3 text-primary/70 font-code text-[10px] rounded-md"
                            >
                              {tag}
                            </span>
                          ))}
                          {post.tags && post.tags.length > 2 && (
                            <span className="px-2 py-0.5 border border-border/30 bg-muted/5 text-muted-foreground font-code text-[10px] rounded-md">
                              +{post.tags.length - 2}
                            </span>
                          )}
                        </div>

                        {/* Read More Link */}
                        <div className="text-xs font-code font-bold text-primary flex items-center group-hover:text-accent transition-colors pt-3 border-t border-border/30">
                          <span>Read Article</span>
                          <ArrowRight className="ml-1 h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                        </div>
                      </div>

                    </GlowingEffect>
                  </Link>
                </motion.div>
              )
            })}
        </motion.div>

        {/* View All Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="text-center mt-12"
        >
          <Link href="/blog">
            <Button
              variant="outline"
              size="lg"
              className="group border-border hover:bg-muted/50 font-medium"
            >
              View All Articles
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </Link>
        </motion.div>

      </div>
    </section>
  )
}

export default BlogSection
