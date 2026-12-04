'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Mail, Phone, MapPin, Clock, Send, Loader2, CheckCircle, AlertCircle } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'

const contactInfo = [
  {
    icon: MapPin,
    title: 'Visit Us',
    details: 'Barahachhetra - 1, Biratnagar, Morang, Koshi Province, Nepal',
    href: 'https://maps.google.com/?q=Barahachhetra,Biratnagar,Morang,Nepal',
  },
  {
    icon: Phone,
    title: 'Call Us',
    details: '+977-21-XXXXXXX\n+977-98XXXXXXXX',
    href: 'tel:+97721XXXXXXX',
  },
  {
    icon: Mail,
    title: 'Email Us',
    details: 'hello@bansa.com.np\nsupport@bansa.com.np',
    href: 'mailto:hello@bansa.com.np',
  },
  {
    icon: Clock,
    title: 'Office Hours',
    details: 'Sunday - Friday: 9:00 AM - 6:00 PM (NPT)\nSaturday: Closed',
    href: null,
  },
]

const faqs = [
  {
    question: 'How long does the free trial last?',
    answer: '14 days with full access to all features. No credit card required to start.',
  },
  {
    question: 'Do I need to buy any hardware?',
    answer: 'No. Bansa runs on any device with a browser — phones, tablets, laptops. For kitchen display, any TV or monitor with a browser works. Thermal printers (58mm/80mm) are optional for receipts.',
  },
  {
    question: 'Is my data safe?',
    answer: 'Yes. Data is encrypted in transit (TLS 1.3) and at rest (AES-256). Hosted on AWS Singapore with SOC 2 Type II compliance. Daily automated backups with 90-day retention.',
  },
  {
    question: 'Can I import my existing menu?',
    answer: 'Yes. We provide a CSV template for bulk import. Our team can assist with migration during your trial period.',
  },
  {
    question: 'What payment methods do you accept?',
    answer: 'Subscription renewals are paid through eSewa. Owners initiate each renewal manually — no automatic charges. Cash payments at the restaurant are recorded in the system.',
  },
  {
    question: 'Do you provide training?',
    answer: 'Yes. We offer a 30-minute onboarding call for all new customers. Video tutorials and documentation are available 24/7. Priority support includes WhatsApp access for urgent issues.',
  },
  {
    question: 'What happens after the trial ends?',
    answer: 'You can upgrade to a paid plan. If you don\'t, your account enters a 7-day read-only grace period, then is suspended. Your data is preserved for 90 days.',
  },
  {
    question: 'Can I use Bansa for multiple outlets?',
    answer: 'Yes. The Multi-Outlet plan supports unlimited outlets with centralized reporting, stock transfers, and role-based access per location. Contact sales for custom pricing.',
  },
]

export default function ContactForm() {
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    phone: '',
    outletName: '',
    outletsCount: '1',
    message: '',
  })
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('submitting')
    setErrorMessage('')

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500))
      setStatus('success')
      setFormState({
        name: '',
        email: '',
        phone: '',
        outletName: '',
        outletsCount: '1',
        message: '',
      })
    } catch {
      setStatus('error')
      setErrorMessage('Something went wrong. Please try again or email us directly at hello@bansa.com.np')
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormState(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
      {/* Contact Form */}
      <div className="lg:col-span-2 space-y-8">
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-2xl">Send us a message</CardTitle>
            <p className="text-muted-foreground mt-2">We typically respond within 2 hours during business hours.</p>
          </CardHeader>
          <CardContent>
            {status === 'success' ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <CheckCircle className="h-16 w-16 text-green-600 mb-4" aria-hidden="true" />
                <h3 className="text-xl font-bold text-foreground mb-2">Message sent!</h3>
                <p className="text-muted-foreground mb-6">Thanks for reaching out. We&apos;ll get back to you at {formState.email} within 2 hours.</p>
                <Button variant="outline" onClick={() => setStatus('idle')}>Send another message</Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name *</Label>
                    <Input
                      id="name"
                      name="name"
                      value={formState.name}
                      onChange={handleChange}
                      placeholder="Your name"
                      required
                      disabled={status === 'submitting'}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address *</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={formState.email}
                      onChange={handleChange}
                      placeholder="you@restaurant.com"
                      required
                      disabled={status === 'submitting'}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={formState.phone}
                      onChange={handleChange}
                      placeholder="+977-98XXXXXXXX"
                      disabled={status === 'submitting'}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="outletsCount">Number of Outlets *</Label>
                    <select
                      id="outletsCount"
                      name="outletsCount"
                      value={formState.outletsCount}
                      onChange={handleChange}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={status === 'submitting'}
                    >
                      <option value="1">1 outlet</option>
                      <option value="2-3">2-3 outlets</option>
                      <option value="4-10">4-10 outlets</option>
                      <option value="10+">10+ outlets</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="outletName">Outlet/Restaurant Name *</Label>
                  <Input
                    id="outletName"
                    name="outletName"
                    value={formState.outletName}
                    onChange={handleChange}
                    placeholder="e.g., Himalayan Kitchen"
                    required
                    disabled={status === 'submitting'}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">How can we help? *</Label>
                  <Textarea
                    id="message"
                    name="message"
                    value={formState.message}
                    onChange={handleChange}
                    placeholder="Tell us about your restaurant, what you're looking for, or any questions you have..."
                    rows={5}
                    required
                    disabled={status === 'submitting'}
                  />
                </div>

                {status === 'error' && (
                  <div className="flex items-center gap-2 p-4 rounded-lg bg-red-500/10 text-red-600 border border-red-500/20">
                    <AlertCircle className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                    <p className="text-sm">{errorMessage}</p>
                  </div>
                )}

                <Button type="submit" className="w-full py-3 text-lg" disabled={status === 'submitting'}>
                  {status === 'submitting' ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin mr-2" aria-hidden="true" />
                      Sending...
                    </>
                  ) : (
                    <>
                      Send Message
                      <Send className="h-5 w-5 ml-2" aria-hidden="true" />
                    </>
                  )}
                </Button>

                <p className="text-xs text-muted-foreground text-center">
                  By submitting, you agree to our <Link href="#" className="underline hover:text-foreground">Privacy Policy</Link> and <Link href="#" className="underline hover:text-foreground">Terms of Service</Link>.
                </p>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Office Location */}
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-2xl">Our Office</CardTitle>
            <p className="text-muted-foreground mt-2">Come visit us in Biratnagar — chiya on us.</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-4">
              <MapPin className="h-6 w-6 text-primary flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h4 className="font-medium text-foreground">Barahachhetra - 1, Biratnagar</h4>
                <p className="text-sm text-muted-foreground">Morang, Koshi Province, Nepal</p>
                <a
                  href="https://maps.google.com/?q=Barahachhetra,Biratnagar,Morang,Nepal"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-primary hover:underline mt-2"
                >
                  Open in Google Maps
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>
            <Separator />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h4 className="font-medium text-foreground">Phone</h4>
                  <p className="text-sm text-muted-foreground">+977-21-XXXXXXX</p>
                  <p className="text-sm text-muted-foreground">+977-98XXXXXXXX (WhatsApp)</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h4 className="font-medium text-foreground">Email</h4>
                  <p className="text-sm text-muted-foreground">hello@bansa.com.np</p>
                  <p className="text-sm text-muted-foreground">support@bansa.com.np</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h4 className="font-medium text-foreground">Hours (NPT)</h4>
                  <p className="text-sm text-muted-foreground">Sun - Fri: 9:00 AM - 6:00 PM</p>
                  <p className="text-sm text-muted-foreground">Saturday: Closed</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sidebar: Contact Info + FAQ */}
      <div className="space-y-8">
        {/* Quick Contact Cards */}
        <div className="space-y-4">
          {contactInfo.map((item) => (
            <Card key={item.title} className="border-border/50 hover:border-primary/50 transition-colors">
              <CardContent className="pt-6 pb-4 px-6">
                <div className="flex items-start gap-4">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary flex-shrink-0">
                    <item.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-foreground">{item.title}</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-line mt-1">{item.details}</p>
                    {item.href && (
                      <a
                        href={item.href}
                        target={item.href.startsWith('http') ? '_blank' : undefined}
                        rel={item.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                        className="inline-flex items-center gap-1 text-sm text-primary hover:underline mt-2"
                      >
                        {item.href.startsWith('mailto:') || item.href.startsWith('tel:') ? 'Tap to contact' : 'Open map'}
                      </a>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* FAQ Accordion */}
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-2xl">Frequently Asked Questions</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <dl className="space-y-1" role="list">
              {faqs.map((faq, index) => (
                <FAQItem key={index} faq={faq} index={index} />
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function FAQItem({ faq, index }: { faq: typeof faqs[0]; index: number }) {
  const [open, setOpen] = useState(index === 0)

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full px-6 py-4 font-medium text-foreground bg-muted/30 flex items-center justify-between gap-4 text-left hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-expanded={open}
        aria-controls={`faq-answer-${index}`}
      >
        {faq.question}
        <svg
          className={cn('h-5 w-5 text-muted-foreground flex-shrink-0 transition-transform', open && 'rotate-180')}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      <dd
        id={`faq-answer-${index}`}
        role="region"
        aria-labelledby={`faq-question-${index}`}
        className={cn('px-6 text-muted-foreground overflow-hidden transition-all duration-300', open ? 'py-4' : 'h-0 opacity-0')}
      >
        {faq.answer}
      </dd>
    </div>
  )
}