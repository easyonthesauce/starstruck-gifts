export type Product = {
  id: string
  name: string
  slug: string
  description: string
  price: number
  stock_quantity: number
  images: string[]
  category: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export type Order = {
  id: string
  stripe_session_id: string
  customer_email: string
  customer_name: string
  status: 'pending' | 'paid' | 'fulfilled' | 'refunded' | 'cancelled'
  items: OrderItem[]
  total: number
  shipping_address: ShippingAddress
  created_at: string
}

export type OrderItem = {
  product_id: string
  product_name: string
  quantity: number
  price_at_time: number
}

export type ShippingAddress = {
  line1: string
  line2?: string
  city: string
  state: string
  postal_code: string
  country: string
}

export type ContactMessage = {
  id: string
  customer_email: string
  customer_name: string
  order_id?: string
  subject: string
  body: string
  status: 'open' | 'replied' | 'closed'
  reply?: string
  created_at: string
}

export type BlogPost = {
  id: string
  title: string
  slug: string
  content: string
  excerpt: string
  published: boolean
  created_at: string
}

export type AgentLog = {
  id: string
  agent: 'product' | 'customer_service' | 'marketing' | 'ops'
  action: string
  details: Record<string, unknown>
  created_at: string
}

export type CartItem = {
  product: Product
  quantity: number
}
