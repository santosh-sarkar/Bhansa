import { Metadata } from 'next'
import { routes } from '@/config/routes'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckIcon, ChefHat, CreditCard, Smartphone, Users, Truck, BarChart3, Shield, Clock, Quote } from 'lucide-react'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Restaurant OS - Orders, Inventory & Payments',
  description: 'Streamline your restaurant operations with Bansa. QR ordering, real-time kitchen display, inventory management, and integrated payments.',
}

const features = [
  {
    icon: Smartphone,
    title: 'QR Code Ordering',
    description: 'Guests scan, browse menu, and order from their phones. No app download required.',
    outcome: 'Reduces order errors by 90% and cuts table turnover time in half.',
    details: ['Mobile-first responsive menu', 'Real-time availability sync', 'Multi-language support (Nepali/English)', 'Split bills & tip options'],
  },
  {
    icon: ChefHat,
    title: 'Kitchen Display System',
    description: 'Real-time order tickets with timers, status updates, and priority management.',
    outcome: 'Eliminates paper tickets. Kitchen sees orders instantly with prep-time tracking.',
    details: ['Color-coded ticket aging', 'Bump bar / touchscreen support', 'Course firing (starters → mains)', 'Audio + visual alerts for rush'],
  },
  {
    icon: Users,
    title: 'Staff Management',
    description: 'Role-based access for waiters, kitchen, managers, and owners across multiple outlets.',
    outcome: 'Each role sees exactly what they need — nothing more, nothing less.',
    details: ['Owner / Manager / Waiter / Kitchen roles', 'Per-outlet permissions', 'Shift-based scheduling', 'Audit log for all actions'],
  },
  {
    icon: CreditCard,
    title: 'Cash Billing',
    description: 'Record cash payments with automatic bill generation and receipt printing.',
    outcome: 'Zero manual math. Bills generate instantly with tax, service charge, and discounts.',
    details: ['Auto-calculated VAT (13%)', 'Service charge configurable', 'Thermal printer support (58/80mm)', 'Daily cash reconciliation report'],
  },
  {
    icon: Truck,
    title: 'Inventory & Recipes',
    description: 'Auto-deduction on order confirmation, low-stock alerts, wastage tracking, and recipe costing.',
    outcome: 'Know exact food cost per dish. Get alerted before you run out.',
    details: ['Sub-recipe support (mise en place)', 'Wastage log with reason codes', 'Purchase order generation', 'Stock transfer between outlets'],
  },
  {
    icon: BarChart3,
    title: 'Analytics Dashboard',
    description: 'Revenue, top items, peak hours, and multi-outlet consolidated reports.',
    outcome: 'Decisions backed by data, not gut feel. Export to Excel for your accountant.',
    details: ['Hourly / daily / weekly revenue', 'Top-selling items by margin', 'Peak hour heatmap', 'Multi-outlet consolidated view'],
  },
]

const stats = [
  { value: '50+', label: 'Restaurants in Nepal' },
  { value: '99.9%', label: 'Uptime SLA' },
  { value: '14', label: 'Day Free Trial' },
  { value: '0', label: 'Setup Fees' },
]

const testimonials = [
  {
    quote: "Bansa cut our order errors to nearly zero. The kitchen sees tickets instantly, and we've reduced table turnover from 45 to 22 minutes. Best investment we made this year.",
    author: "Rajesh Shrestha",
    role: "Owner",
    outlet: "Himalayan Kitchen, Biratnagar",
    avatar: "RS",
  },
  {
    quote: "Multi-outlet reporting used to take my accountant 3 days. Now it's one click. I can see which outlet is profitable and which needs attention — from my phone.",
    author: "Priya Sharma",
    role: "Regional Manager",
    outlet: "Momo Nation (3 outlets), Kathmandu",
    avatar: "PS",
  },
  {
    quote: "The inventory auto-deduction means I never run out of chicken momo on a Saturday. Low-stock alerts come to my WhatsApp. My wastage dropped 40% in month one.",
    author: "Deepak Gurung",
    role: "Head Chef",
    outlet: "Gurkha Grill, Pokhara",
    avatar: "DG",
  },
  {
    quote: "Staff onboarding took hours. Now a new waiter is taking orders in 10 minutes. Role permissions mean they only see tables — not revenue, not inventory. Clean and safe.",
    author: "Anita Rai",
    role: "Floor Manager",
    outlet: "Thakali Bhanchha, Dharan",
    avatar: "AR",
  },
]

const steps = [
  {
    number: '1',
    title: 'Create Account',
    description: 'Sign up, verify email, and your organization with a default outlet is ready. No credit card, no setup fee.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
  {
    number: '2',
    title: 'Set Up Menu',
    description: 'Add categories, items, variants, and prices. Upload photos. Set per-outlet overrides. Import from CSV if you have existing data.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
    ),
  },
  {
    number: '3',
    title: 'Print QR Codes & Go Live',
    description: 'Generate table QR codes, print tent cards, and start taking orders immediately. Staff training takes 10 minutes.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        <rect x="9" y="13" width="6" height="6" rx="1" />
      </svg>
    ),
  },
]

const trustBadges = [
  { label: 'SOC 2 Type II Certified', icon: Shield },
  { label: 'Data hosted in Singapore (AWS)', icon: Shield },
  { label: 'eSewa verified partner', icon: CreditCard },
  { label: '99.9% uptime SLA', icon: Clock },
]

export default function LandingPage() {
  return (
    <div className="flex-1">
      {/* Skip Link */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Hero Section */}
      <section className="relative py-20 md:py-32 lg:py-40 overflow-hidden" aria-labelledby="hero-heading">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            {/* Trust indicator */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/5 text-primary text-sm font-medium mb-8" style={{ animation: 'fadeInUp 0.6s ease-out' }}>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
              </span>
              Trusted by 50+ restaurants across Nepal
            </div>

            <h1 id="hero-heading" className="font-heading text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight text-foreground mb-6 leading-[1.1]" style={{ animation: 'fadeInUp 0.6s ease-out 0.1s both' }}>
              Restaurant OS that{' '}
              <span className="text-primary">just works</span>
            </h1>

            <p className="text-lg md:text-xl lg:text-2xl text-muted-foreground mb-10 max-w-3xl mx-auto leading-relaxed" style={{ animation: 'fadeInUp 0.6s ease-out 0.2s both' }}>
              QR ordering, kitchen display, inventory, payments — one platform built for Nepali restaurants. No hardware to buy. No complex setup. Start taking orders in 15 minutes.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16" style={{ animation: 'fadeInUp 0.6s ease-out 0.3s both' }}>
              <Link href={routes.register}>
                <Button size="lg" className="w-full sm:w-auto gap-2 text-lg px-8 py-3">
                  Start Free Trial
                  <ChefHat className="h-5 w-5" aria-hidden="true" />
                </Button>
              </Link>
              <Link href={routes.pricing}>
                <Button size="lg" variant="outline" className="w-full sm:w-auto text-lg px-8 py-3">
                  View Pricing
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground" style={{ animation: 'fadeInUp 0.6s ease-out 0.4s both' }}>
              <span className="flex items-center gap-2">
                <CheckIcon className="h-4 w-4 text-primary" aria-hidden="true" />
                No credit card required
              </span>
              <span className="flex items-center gap-2">
                <CheckIcon className="h-4 w-4 text-primary" aria-hidden="true" />
                14-day full access trial
              </span>
              <span className="flex items-center gap-2">
                <CheckIcon className="h-4 w-4 text-primary" aria-hidden="true" />
                Cancel anytime
              </span>
            </div>
          </div>

          {/* Product Illustration */}
          <div className="mt-16 relative" style={{ animation: 'fadeInUp 0.8s ease-out 0.5s both' }}>
            <ProductIllustration />
          </div>
        </div>
      </section>

      {/* Trust Bar */}
      <section className="py-16 border-y border-border" aria-labelledby="trust-heading">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-12">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <div className="font-heading text-4xl md:text-5xl lg:text-6xl font-bold text-foreground">
                    {stat.value}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Security/Trust Badges */}
      <section className="py-12 bg-muted/30 border-y border-border" aria-labelledby="security-heading">
        <div className="container mx-auto px-4">
          <h2 id="security-heading" className="sr-only">Security & Compliance</h2>
          <div className="flex flex-wrap items-center justify-center gap-8 text-sm text-muted-foreground">
            {trustBadges.map((badge, i) => (
              <span key={i} className="flex items-center gap-2">
                <badge.icon className="h-4 w-4 text-primary/60" aria-hidden="true" />
                {badge.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 md:py-32" aria-labelledby="features-heading">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 id="features-heading" className="font-heading text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              Everything you need to run your restaurant
            </h2>
            <p className="text-muted-foreground text-lg">
              From the front of house to the kitchen, Bansa covers every workflow — built specifically for how Nepali restaurants operate.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <FeatureCard key={feature.title} feature={feature} index={index} />
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-24 md:py-32 bg-muted/30" aria-labelledby="how-it-works-heading">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 id="how-it-works-heading" className="font-heading text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              Get running in minutes, not weeks
            </h2>
            <p className="text-muted-foreground text-lg">
              No hardware to install. No complex setup. Just sign up and start serving.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {steps.map((step, index) => (
              <StepCard key={step.number} step={step} index={index} total={steps.length} />
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-24 md:py-32" aria-labelledby="testimonials-heading">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 id="testimonials-heading" className="font-heading text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              Used by restaurants across Nepal
            </h2>
            <p className="text-muted-foreground text-lg">
              Real results from real kitchens — from Biratnagar to Pokhara.
            </p>
          </div>

          <TestimonialCarousel testimonials={testimonials} />
        </div>
      </section>

      {/* Final CTA */}
      <section id="cta" className="py-24 md:py-32 bg-primary text-primary-foreground" aria-labelledby="cta-heading">
        <div className="container mx-auto px-4 text-center">
          <h2 id="cta-heading" className="font-heading text-3xl md:text-4xl lg:text-5xl font-bold mb-4">
            Ready to modernize your restaurant?
          </h2>
          <p className="text-primary-foreground/80 text-lg mb-8 max-w-2xl mx-auto">
            Join 50+ restaurants already using Bansa to streamline operations, reduce errors, and increase revenue.
          </p>
          <Link href={routes.register}>
            <Button size="lg" variant="secondary" className="gap-2 text-lg px-8 py-3">
              Start Your Free Trial
              <ChefHat className="h-5 w-5" aria-hidden="true" />
            </Button>
          </Link>
          <p className="mt-4 text-sm text-primary-foreground/60">
            No credit card required · 14-day full access · Cancel anytime
          </p>
        </div>
      </section>
    </div>
  )
}

// ===== Components =====

function ProductIllustration() {
  return (
    <div className="relative max-w-5xl mx-auto">
      {/* Desktop mockup frame */}
      <div className="relative bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
        {/* Browser chrome */}
        <div className="flex items-center gap-2 px-4 py-3 bg-muted/50 border-b border-border">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <div className="w-3 h-3 rounded-full bg-green-500" />
          </div>
          <div className="flex-1 text-center text-xs text-muted-foreground font-mono">
            app.bansa.com.np / dashboard
          </div>
          <div className="w-24" />
        </div>

        {/* Dashboard content */}
        <div className="p-6 md:p-8 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="font-heading text-xl font-bold text-foreground">Himalayan Kitchen</h3>
              <p className="text-sm text-muted-foreground">Biratnagar • Outlet 1 of 3</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-500/10 text-green-600 dark:text-green-400 text-sm font-medium">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-green-500" />
                </span>
                Live
              </span>
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Today's Revenue" value="Rs 47,320" change="+12%" positive />
            <StatCard label="Orders" value="34" change="+3" positive />
            <StatCard label="Avg. Order" value="Rs 1,392" change="-2%" positive={false} />
            <StatCard label="Tables Active" value="8/12" change="" positive />
          </div>

          {/* Orders feed */}
          <div className="border border-border rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-muted/30">
              <h4 className="font-medium text-sm text-foreground">Live Orders</h4>
            </div>
            <div className="divide-y divide-border">
              {[
                { table: 'Table 3', items: 'Chicken Momo x2, Thukpa x1', time: '2 min ago', status: 'new', statusLabel: 'New' },
                { table: 'Table 7', items: 'Dal Bhat Set x3', time: '5 min ago', status: 'preparing', statusLabel: 'Preparing' },
                { table: 'Table 2', items: 'Veg Momo x1, Chowmein x2', time: '8 min ago', status: 'ready', statusLabel: 'Ready' },
                { table: 'Table 10', items: 'Buff Sekuwa x1, Rice x2', time: '12 min ago', status: 'preparing', statusLabel: 'Preparing' },
              ].map((order, i) => (
                <div key={i} className="px-4 py-3 hover:bg-muted/30 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 text-primary text-sm font-medium">
                        {order.table.split(' ')[1]}
                      </span>
                      <div>
                        <p className="font-medium text-sm text-foreground">{order.table}</p>
                        <p className="text-xs text-muted-foreground">{order.items}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground">{order.time}</span>
                      <StatusBadge status={order.status}>{order.statusLabel}</StatusBadge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick actions */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <QuickAction icon={<Smartphone className="h-5 w-5" />} label="QR Menu" />
            <QuickAction icon={<BarChart3 className="h-5 w-5" />} label="Analytics" />
            <QuickAction icon={<Users className="h-5 w-5" />} label="Staff" />
            <QuickAction icon={<Truck className="h-5 w-5" />} label="Inventory" />
          </div>
        </div>
      </div>

      {/* Subtle shadow/depth */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full h-8 bg-gradient-to-t from-background to-transparent opacity-50 pointer-events-none rounded-xl" />
    </div>
  )
}

function StatCard({ label, value, change, positive }: { label: string; value: string; change: string; positive: boolean }) {
  return (
    <div className="p-4 rounded-lg bg-muted/30 border border-border">
      <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
      <p className="font-heading text-2xl font-bold text-foreground mt-1">{value}</p>
      {change && (
        <p className={cn('text-xs font-medium mt-1', positive ? 'text-green-600' : 'text-red-600')}>
          {change} vs yesterday
        </p>
      )}
    </div>
  )
}

function StatusBadge({ status, children }: { status: string; children: React.ReactNode }) {
  const variants = {
    new: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    preparing: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400',
    ready: 'bg-green-500/10 text-green-600 dark:text-green-400',
  }
  return (
    <span className={cn('inline-flex items-center px-2 py-1 rounded-full text-xs font-medium', variants[status as keyof typeof variants])}>
      {children}
    </span>
  )
}

function QuickAction({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <button className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors text-left">
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">{icon}</span>
      <span className="text-sm font-medium text-foreground">{label}</span>
    </button>
  )
}

function FeatureCard({ feature, index }: { feature: typeof features[0]; index: number }) {
  return (
    <Card className="h-full border-border/50 hover:border-primary/50 hover:shadow-lg transition-all duration-300 group" style={{ animationDelay: `${index * 100}ms` }}>
      <CardHeader>
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary mb-4 group-hover:scale-110 transition-transform">
          <feature.icon className="h-6 w-6" aria-hidden="true" />
        </div>
        <CardTitle className="text-lg">{feature.title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-muted-foreground">{feature.description}</p>
        <p className="text-sm text-foreground font-medium bg-primary/5 text-primary px-3 py-2 rounded-lg">
          {feature.outcome}
        </p>
        <ul className="space-y-2 pt-2 border-t border-border">
          {feature.details.map((detail, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
              <CheckIcon className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" aria-hidden="true" />
              {detail}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

function StepCard({ step, index, total }: { step: typeof steps[0]; index: number; total: number }) {
  return (
    <div className="relative flex flex-col items-center text-center">
      {index < total - 1 && (
        <div className="absolute left-1/2 top-8 -translate-x-1/2 w-1 h-full bg-border hidden md:block" aria-hidden="true" />
      )}
      <div className="relative z-10 flex flex-col items-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground text-2xl font-bold mb-4">
          {step.number}
        </div>
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary mb-4" aria-hidden="true">
          {step.icon}
        </div>
        <h3 className="font-heading text-xl font-bold mb-2">{step.title}</h3>
        <p className="text-muted-foreground max-w-xs">{step.description}</p>
      </div>
    </div>
  )
}

interface Testimonial {
  quote: string
  author: string
  role: string
  outlet: string
  avatar: string
}

function TestimonialCarousel({ testimonials }: { testimonials: Testimonial[] }) {
  return (
    <div className="max-w-5xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {testimonials.map((testimonial, index) => (
          <Card key={testimonial.author} className="h-full border-border/50 hover:border-primary/50 transition-colors" style={{ animationDelay: `${index * 150}ms` }}>
            <CardContent className="pt-6 pb-4 px-6">
              <div className="flex items-start gap-2 mb-4">
                <Quote className="h-5 w-5 text-primary/30 flex-shrink-0 mt-1" aria-hidden="true" />
                <p className="text-foreground flex-1 leading-relaxed">&ldquo;{testimonial.quote}&rdquo;</p>
              </div>
              <div className="flex items-center gap-3 pt-4 border-t border-border">
                <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-medium text-sm">
                  {testimonial.avatar}
                </div>
                <div>
                  <p className="font-medium text-sm text-foreground">{testimonial.author}</p>
                  <p className="text-xs text-muted-foreground">{testimonial.role}</p>
                  <p className="text-xs text-muted-foreground">{testimonial.outlet}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}