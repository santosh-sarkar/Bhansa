import { Metadata } from 'next'
import ContactForm from './ContactForm'

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Get in touch with Bansa. We\'re based in Biratnagar, Nepal and ready to help your restaurant succeed.',
}

export default function ContactPage() {
  return (
    <div className="flex-1">
      <a href="#main-content" className="skip-link">Skip to main content</a>

      {/* Page Header */}
      <section className="py-16 md:py-24 bg-muted/30 border-b border-border" aria-labelledby="page-title">
        <div className="container mx-auto px-4 text-center">
          <h1 id="page-title" className="font-heading text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground mb-4">
            Get in touch
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Have questions? Want a demo? Ready to get started? We&apos;re based in Biratnagar and here to help.
          </p>
        </div>
      </section>

      <main id="main-content" className="flex-1 py-16 md:py-24">
        <div className="container mx-auto px-4">
          <ContactForm />
        </div>
      </main>

      {/* CTA Banner */}
      <section className="py-16 bg-primary text-primary-foreground" aria-labelledby="contact-cta-heading">
        <div className="container mx-auto px-4 text-center">
          <h2 id="contact-cta-heading" className="font-heading text-3xl md:text-4xl font-bold mb-4">
            Ready to get started?
          </h2>
          <p className="text-primary-foreground/80 text-lg mb-8 max-w-2xl mx-auto">
            Start your 14-day free trial today. No credit card required. Full access to all features.
          </p>
          <a href="/register">
            <button className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-white text-primary hover:bg-primary-foreground/90 h-11 px-8">
              Start Free Trial
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          </a>
        </div>
      </section>
    </div>
  )
}