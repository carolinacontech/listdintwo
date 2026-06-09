import React from 'react';
import { Link } from 'react-router-dom';
import {
  Users, Calendar, CheckCircle2, Mail, QrCode, BarChart3,
  Sparkles, Heart, ArrowRight, Star
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export function Landing() {
  const features = [
    {
      icon: <Users className="w-6 h-6" />,
      title: 'Guest Management',
      description: 'Effortlessly manage your guest list with CSV import, filtering, and real-time updates.',
    },
    {
      icon: <Mail className="w-6 h-6" />,
      title: 'Digital Invitations',
      description: 'Send beautiful email invitations with one-click RSVP tracking.',
    },
    {
      icon: <CheckCircle2 className="w-6 h-6" />,
      title: 'RSVP Tracking',
      description: 'Monitor responses in real-time with automated reminders for pending guests.',
    },
    {
      icon: <QrCode className="w-6 h-6" />,
      title: 'Fast Check-In',
      description: 'Check in guests instantly with QR codes. Works offline for seamless event day operations.',
    },
    {
      icon: <Calendar className="w-6 h-6" />,
      title: 'Seating Arrangement',
      description: 'Drag and drop seating planner to organize your guests at tables effortlessly.',
    },
    {
      icon: <BarChart3 className="w-6 h-6" />,
      title: 'Smart Analytics',
      description: 'Track RSVP rates, guest counts, and event metrics in a beautiful dashboard.',
    },
  ];

  return (
    <div className="min-h-screen bg-brand-dark">
      <nav className="fixed top-0 left-0 right-0 z-50 bg-brand-dark/90 backdrop-blur-sm border-b border-brand-gold/10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-brand-gold" />
            <span className="text-2xl font-serif text-brand-gold">ListdIn</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/login">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link to="/register">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      <section className="pt-32 pb-20 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-brand-gold/10 rounded-full text-brand-gold text-sm mb-6">
            <Star className="w-4 h-4" />
            <span>The modern way to manage event guests</span>
          </div>

          <h1 className="text-4xl md:text-6xl lg:text-7xl font-serif text-brand-cream mb-6 leading-tight">
            Perfect Guest Lists,
            <br />
            <span className="text-brand-gold">Flawless Events</span>
          </h1>

          <p className="text-lg md:text-xl text-brand-cream/60 max-w-2xl mx-auto mb-10">
            From weddings to conferences, ListdIn helps you manage invitations,
            track RSVPs, arrange seating, and check in guests with ease.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register">
              <Button size="lg">
                Start Free
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <span className="text-brand-cream/40 text-sm">No credit card required</span>
          </div>
        </div>

        <div className="max-w-6xl mx-auto mt-16 rounded-2xl overflow-hidden bg-brand-dark-light border border-brand-gold/10">
          <img
            src="https://images.pexels.com/photos/169190/pexels-photo-169190.jpeg?auto=compress&cs=tinysrgb&w=1400"
            alt="Elegant event setup"
            className="w-full h-[500px] object-cover"
          />
        </div>
      </section>

      <section className="py-20 px-4 bg-brand-dark-light">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-serif text-brand-cream mb-4">
              Everything You Need
            </h2>
            <p className="text-brand-cream/60 max-w-2xl mx-auto">
              A complete suite of tools designed for event professionals and hosts
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="p-6">
                <div className="w-12 h-12 rounded-lg bg-brand-gold/20 flex items-center justify-center text-brand-gold mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-serif text-brand-cream mb-2">
                  {feature.title}
                </h3>
                <p className="text-brand-cream/60">
                  {feature.description}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-serif text-brand-cream mb-6">
                Designed for
                <br />
                <span className="text-brand-gold">Every Event Type</span>
              </h2>
              <p className="text-brand-cream/60 mb-8">
                Whether you're planning an intimate wedding, a corporate conference,
                or a grand celebration, ListdIn adapts to your needs.
              </p>

              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-brand-gold/20 flex items-center justify-center text-brand-gold flex-shrink-0">
                    <Heart className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-brand-cream font-medium">Weddings</h4>
                    <p className="text-brand-cream/60 text-sm">
                      Plus-one tracking, dietary restrictions, and seating charts
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-brand-gold/20 flex items-center justify-center text-brand-gold flex-shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-brand-cream font-medium">Conferences</h4>
                    <p className="text-brand-cream/60 text-sm">
                      Badge printing, session tracking, and networking features
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-brand-gold/20 flex items-center justify-center text-brand-gold flex-shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-brand-cream font-medium">Parties & Galas</h4>
                    <p className="text-brand-cream/60 text-sm">
                      VIP lists, table assignments, and instant check-in
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden">
              <img
                src="https://images.pexels.com/photos/169189/pexels-photo-169189.jpeg?auto=compress&cs=tinysrgb&w=1200"
                alt="Wedding reception"
                className="w-full h-[500px] object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-gradient-to-b from-brand-dark to-brand-dark-light">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-serif text-brand-cream mb-6">
            Ready to Transform Your Events?
          </h2>
          <p className="text-brand-cream/60 mb-10 max-w-2xl mx-auto">
            Join hundreds of event organizers who trust ListdIn to manage their guests.
            Start your first event today.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register">
              <Button size="lg">
                Create Free Account
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>

          <p className="text-brand-cream/40 text-sm mt-6">
            Free to use. Upgrade for advanced features.
          </p>
        </div>
      </section>

      <footer className="py-8 px-4 border-t border-brand-gold/10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-gold" />
            <span className="text-lg font-serif text-brand-gold">ListdIn</span>
          </div>
          <div className="text-brand-cream/40 text-sm">
            © {new Date().getFullYear()} ListdIn. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
