
'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import Image from 'next/image';
import { useAuth } from './AuthProvider';

export default function Home() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: email.trim() }),
      });

      if (response.ok) {
        setSubmitted(true);
        setEmail('');
      } else {
        const errorData = await response.json();
        console.error('Failed to submit email:', errorData.error);
        // Still show success to user for better UX, even if email was already registered
        setSubmitted(true);
        setEmail('');
      }
    } catch (error) {
      console.error('Error submitting email:', error);
      // Show error to user or handle gracefully
      alert('Failed to join waitlist. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <div className="min-h-screen bg-black text-white overflow-hidden">
      {/* Header Navigation */}
      <header className="absolute top-0 left-0 right-0 z-50 py-3 md:py-4">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Image
                src="/logo.png"
                alt="RealAnima Logo"
                width={24}
                height={24}
                className="mr-2 sm:w-[28px] sm:h-[28px]"
              />
              <span className="font-medium text-base sm:text-lg bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">RealAnima</span>
            </div>

            <nav className="flex space-x-4 sm:space-x-6 md:space-x-8">
              <a href="#features" className="text-gray-300 hover:text-blue-400 transition-colors text-xs sm:text-sm">Features</a>
              <a href="#pricing" className="text-gray-300 hover:text-purple-400 transition-colors text-xs sm:text-sm">Pricing</a>
              <a href="#faq" className="text-gray-300 hover:text-orange-400 transition-colors text-xs sm:text-sm">FAQ</a>
            </nav>

          </div>
        </div>
      </header>

      {/* Hero Section optimized for mobile */}
      <section className="relative min-h-screen flex items-center" style={{ zIndex: 1 }}>
        {/* Enhanced mobile background */}
        <div className="absolute inset-0 grid-background opacity-10"></div>
        
        {/* Enhanced gradient overlay for mobile */}
        <div className="absolute inset-0 bg-gradient-to-br from-black via-purple-900/20 to-black opacity-90"></div>
        
        {/* Floating orbs for visual interest */}
        <div className="absolute top-20 left-8 w-32 h-32 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-full blur-xl animate-pulse"></div>
        <div className="absolute bottom-32 right-8 w-24 h-24 bg-gradient-to-r from-orange-500/20 to-pink-500/20 rounded-full blur-xl animate-pulse delay-700"></div>

        <div className="container mx-auto px-6 sm:px-8 py-8 relative z-10">
          <div className="flex flex-col md:flex-row items-center">
            {/* Mobile-optimized content section */}
            <div className="w-full md:w-1/2 mb-8 md:mb-0 space-y-6 sm:space-y-8 text-center md:text-left">
              {/* Mobile-first heading with better spacing */}
              <div className="space-y-4">
                <div className="inline-block px-4 py-2 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-full border border-blue-500/30 mb-4">
                  <span className="text-blue-300 text-sm font-medium">✨ Next-Gen AI Experience</span>
                </div>
                
                <h1 className="text-4xl sm:text-5xl md:text-5xl lg:text-6xl font-bold leading-tight" style={{ fontFamily: 'Shocka Serif, serif' }}>
                  Experience
                  <br />
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-orange-400 via-pink-500 to-purple-500">
                    Anime AI Characters
                  </span>
                  <br />
                  Like Never Before
                </h1>
              </div>
              
              {/* Enhanced description with better mobile formatting */}
              <div className="space-y-4">
                <p className="text-base sm:text-lg text-gray-300 leading-relaxed max-w-lg mx-auto md:mx-0">
                  Unleash your imagination. Step into their world, chat, hear their voices, and create your own anime story.
                </p>
                
                {/* Feature highlights for mobile */}
                <div className="flex flex-wrap justify-center md:justify-start gap-3 text-sm">
                  <span className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full border border-blue-500/30">
                    🎭 Authentic Voices
                  </span>
                  <span className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full border border-purple-500/30">
                    💬 Real Conversations  
                  </span>
                  <span className="px-3 py-1 bg-orange-500/20 text-orange-300 rounded-full border border-orange-500/30">
                    ⭐ Your Story
                  </span>
                </div>
              </div>
              
              {/* Enhanced CTA section */}
              <div className="mt-8 sm:mt-10">
                {submitted ? (
                  <div className="max-w-md mx-auto md:mx-0 text-center md:text-left">
                    <div className="text-green-400 text-lg sm:text-xl font-medium mb-3">🎉 Arigatou! You're on the list!</div>
                    <p className="text-gray-400 text-base">Your anime adventure awaits • We'll let you know when it's showtime! ⭐</p>
                  </div>
                ) : (
                  <div className="max-w-md mx-auto md:mx-0">
                    <form onSubmit={handleWaitlistSubmit} className="flex flex-col gap-4">
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email address"
                        className="w-full px-5 py-4 bg-gray-900/60 border border-gray-600/50 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/50 text-base backdrop-blur-sm"
                        required
                        disabled={isSubmitting}
                      />
                      <Button 
                        type="submit"
                        size="lg" 
                        className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white border-0 glow-effect text-base py-4 px-8 rounded-xl font-semibold transition-all duration-300 hover:scale-105 shadow-lg shadow-purple-500/25"
                        disabled={isSubmitting || !email.trim()}
                      >
                        {isSubmitting ? 'Joining...' : 'Join Waitlist'}
                      </Button>
                    </form>
                  </div>
                )}
              </div>
              
              <p className="text-sm text-gray-400 mt-6 text-center md:text-left">
                🚀 Be first to experience anime AI characters • Get early access
              </p>
            </div>

            {/* Desktop image (hidden on mobile) */}
            <div className="hidden md:block w-full md:w-1/2 relative h-[700px] lg:h-[800px] xl:h-[900px] mx-auto animate-float mt-[-60px] mb-[-180px]" style={{ zIndex: 0 }}>
              <Image
                src="/image.png"
                alt="Anime AI Character"
                fill
                style={{ objectFit: 'contain' }}
                className="drop-shadow-[0_0_25px_rgba(79,70,229,0.4)]"
                priority
                sizes="50vw"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16 sm:py-20 md:py-32 relative bg-black" style={{ zIndex: 20 }}>
        <div className="container mx-auto px-4 sm:px-6 relative z-50">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-12 sm:mb-16 md:mb-20" style={{ fontFamily: 'Shocka Serif, serif' }}>
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">What Makes RealAnima Special?</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 md:gap-10 max-w-6xl mx-auto">
            <Card className="bg-gray-900/50 border border-gray-700/30 text-white overflow-hidden hover:translate-y-[-5px] transition-all duration-300 p-3 sm:p-4 backdrop-blur-sm">
              <CardHeader className="pb-3 pt-4 sm:pt-6">
                <CardTitle className="text-blue-400 text-lg sm:text-xl">Voice Conversations</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 text-sm leading-relaxed">
                  Hear characters speak in their authentic voices. Advanced AI creates natural, immersive conversations.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gray-900/50 border border-gray-700/30 text-white overflow-hidden hover:translate-y-[-5px] transition-all duration-300 p-3 sm:p-4 backdrop-blur-sm">
              <CardHeader className="pb-3 pt-4 sm:pt-6">
                <CardTitle className="text-purple-400 text-lg sm:text-xl">True Personalities</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 text-sm leading-relaxed">
                  Each character maintains their unique personality and speech patterns. They respond just like in the anime.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gray-900/50 border border-gray-700/30 text-white overflow-hidden hover:translate-y-[-5px] transition-all duration-300 p-3 sm:p-4 backdrop-blur-sm sm:col-span-2 lg:col-span-1">
              <CardHeader className="pb-3 pt-4 sm:pt-6">
                <CardTitle className="text-cyan-400 text-lg sm:text-xl">Popular Characters</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 text-sm leading-relaxed">
                  Chat with fan-favorite characters from popular anime series. New characters added regularly.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-16 sm:py-20 md:py-32 relative bg-black" style={{ zIndex: 20 }}>
        <div className="container mx-auto px-4 sm:px-6 relative z-50">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-12 sm:mb-16 md:mb-20" style={{ fontFamily: 'Shocka Serif, serif' }}>
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">Simple Pricing for Everyone</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 max-w-5xl mx-auto">
            {/* Free Plan */}
            <Card className="relative border transition-all duration-300 hover:scale-[1.02] flex flex-col h-full rounded-2xl overflow-hidden bg-gray-900/30 border-gray-700/30 shadow-lg sm:col-span-2 lg:col-span-1">
              <CardHeader className="text-center pb-4 sm:pb-6 pt-6 sm:pt-8 relative z-10">
                <CardTitle className="text-xl sm:text-2xl font-bold text-white mb-2" style={{ fontFamily: 'Shocka Serif, serif' }}>Free</CardTitle>
                <CardDescription className="text-gray-400 text-sm">Get started with basic access</CardDescription>
                <div className="mt-4 sm:mt-6 md:mt-8">
                  <span className="text-3xl sm:text-4xl font-bold text-white" style={{ fontFamily: 'Shocka Serif, serif' }}>
                    $0
                  </span>
                  <span className="text-gray-500 text-base">/month</span>
                </div>
              </CardHeader>

              <CardContent className="px-6 flex-grow relative z-10">
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center mr-3 mt-1 flex-shrink-0">
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className="h-2.5 w-2.5 text-white" 
                        viewBox="0 0 20 20" 
                        fill="currentColor"
                      >
                        <path 
                          fillRule="evenodd" 
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                          clipRule="evenodd" 
                        />
                      </svg>
                    </div>
                    <span className="text-gray-300 text-sm">30 messages per day</span>
                  </li>
                  <li className="flex items-start">
                    <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center mr-3 mt-1 flex-shrink-0">
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className="h-2.5 w-2.5 text-white" 
                        viewBox="0 0 20 20" 
                        fill="currentColor"
                      >
                        <path 
                          fillRule="evenodd" 
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                          clipRule="evenodd" 
                        />
                      </svg>
                    </div>
                    <span className="text-gray-300 text-sm">Access to all characters</span>
                  </li>
                  <li className="flex items-start">
                    <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center mr-3 mt-1 flex-shrink-0">
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className="h-2.5 w-2.5 text-white" 
                        viewBox="0 0 20 20" 
                        fill="currentColor"
                      >
                        <path 
                          fillRule="evenodd" 
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                          clipRule="evenodd" 
                        />
                      </svg>
                    </div>
                    <span className="text-gray-300 text-sm">Text responses only</span>
                  </li>
                  <li className="flex items-start">
                    <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center mr-3 mt-1 flex-shrink-0">
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className="h-2.5 w-2.5 text-white" 
                        viewBox="0 0 20 20" 
                        fill="currentColor"
                      >
                        <path 
                          fillRule="evenodd" 
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                          clipRule="evenodd" 
                        />
                      </svg>
                    </div>
                    <span className="text-gray-300 text-sm">Basic conversations</span>
                  </li>
                </ul>
              </CardContent>

              <CardFooter className="px-4 sm:px-6 pb-4 sm:pb-6 mt-auto relative z-10">
                {submitted ? (
                  <div className="w-full">
                    <div className="text-green-400 text-sm font-medium mb-1">🌟 You're in!</div>
                    <p className="text-gray-400 text-xs">Epic anime moments coming soon!</p>
                  </div>
                ) : (
                  <form onSubmit={handleWaitlistSubmit} className="w-full">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address"
                      className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 mb-3 text-sm"
                      required
                      disabled={isSubmitting}
                    />
                    <Button 
                      type="submit"
                      className="w-full bg-gray-600 hover:bg-gray-700 text-white font-medium py-2 sm:py-3 text-sm rounded-lg transition-all duration-200"
                      style={{ fontFamily: 'Shocka Serif, serif' }}
                      disabled={isSubmitting || !email.trim()}
                    >
                      {isSubmitting ? 'Joining...' : 'Join Waitlist'}
                    </Button>
                  </form>
                )}
              </CardFooter>
            </Card>

            {/* Premium Plan */}
            <Card className="relative border transition-all duration-300 hover:scale-[1.02] flex flex-col h-full rounded-2xl overflow-hidden bg-gray-900/50 border-purple-500/50 shadow-lg shadow-purple-500/10">
              <div className="absolute top-4 right-4 z-20">
                <div className="bg-purple-500/20 border border-purple-500/30 text-purple-400 text-xs font-medium px-3 py-1 rounded-full">
                  POPULAR
                </div>
              </div>

              <CardHeader className="text-center pb-6 pt-8 relative z-10">
                <CardTitle className="text-2xl font-bold text-white mb-2" style={{ fontFamily: 'Shocka Serif, serif' }}>Premium</CardTitle>
                <CardDescription className="text-gray-400 text-sm">Enhanced experience with voice</CardDescription>
                <div className="mt-8">
                  <span className="text-4xl font-bold text-white" style={{ fontFamily: 'Shocka Serif, serif' }}>
                    $3.88
                  </span>
                  <span className="text-gray-500 text-base">/month</span>
                </div>
              </CardHeader>

              <CardContent className="px-6 flex-grow relative z-10">
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center mr-3 mt-1 flex-shrink-0">
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className="h-2.5 w-2.5 text-white" 
                        viewBox="0 0 20 20" 
                        fill="currentColor"
                      >
                        <path 
                          fillRule="evenodd" 
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                          clipRule="evenodd" 
                        />
                      </svg>
                    </div>
                    <span className="text-gray-300 text-sm">200 messages per day</span>
                  </li>
                  <li className="flex items-start">
                    <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center mr-3 mt-1 flex-shrink-0">
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className="h-2.5 w-2.5 text-white" 
                        viewBox="0 0 20 20" 
                        fill="currentColor"
                      >
                        <path 
                          fillRule="evenodd" 
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                          clipRule="evenodd" 
                        />
                      </svg>
                    </div>
                    <span className="text-gray-300 text-sm">Access to all characters</span>
                  </li>
                  <li className="flex items-start">
                    <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center mr-3 mt-1 flex-shrink-0">
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className="h-2.5 w-2.5 text-white" 
                        viewBox="0 0 20 20" 
                        fill="currentColor"
                      >
                        <path 
                          fillRule="evenodd" 
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                          clipRule="evenodd" 
                        />
                      </svg>
                    </div>
                    <span className="text-gray-300 text-sm">Text & voice responses</span>
                  </li>
                  <li className="flex items-start">
                    <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center mr-3 mt-1 flex-shrink-0">
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className="h-2.5 w-2.5 text-white" 
                        viewBox="0 0 20 20" 
                        fill="currentColor"
                      >
                        <path 
                          fillRule="evenodd" 
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                          clipRule="evenodd" 
                        />
                      </svg>
                    </div>
                    <span className="text-gray-300 text-sm">Conversation memory</span>
                  </li>
                </ul>
              </CardContent>

              <CardFooter className="px-4 sm:px-6 pb-4 sm:pb-6 mt-auto relative z-10">
                <Button
                  disabled
                  className="w-full bg-gray-600 text-white font-medium py-2 sm:py-3 text-sm rounded-lg cursor-not-allowed opacity-75"
                  style={{ fontFamily: 'Shocka Serif, serif' }}
                >
                  Coming Soon
                </Button>
              </CardFooter>
            </Card>

            {/* Ultimate Plan */}
            <Card className="relative border transition-all duration-300 hover:scale-[1.02] flex flex-col h-full rounded-2xl overflow-hidden bg-gray-900/30 border-gray-700/30 shadow-lg">
              <CardHeader className="text-center pb-6 pt-8 relative z-10">
                <CardTitle className="text-2xl font-bold text-white mb-2" style={{ fontFamily: 'Shocka Serif, serif' }}>Ultimate</CardTitle>
                <CardDescription className="text-gray-400 text-sm">Premium unlimited access</CardDescription>
                <div className="mt-8">
                  <span className="text-4xl font-bold text-white" style={{ fontFamily: 'Shocka Serif, serif' }}>
                    $6.88
                  </span>
                  <span className="text-gray-500 text-base">/month</span>
                </div>
              </CardHeader>

              <CardContent className="px-6 flex-grow relative z-10">
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center mr-3 mt-1 flex-shrink-0">
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className="h-2.5 w-2.5 text-white" 
                        viewBox="0 0 20 20" 
                        fill="currentColor"
                      >
                        <path 
                          fillRule="evenodd" 
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                          clipRule="evenodd" 
                        />
                      </svg>
                    </div>
                    <span className="text-gray-300 text-sm">500 messages per day</span>
                  </li>
                  <li className="flex items-start">
                    <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center mr-3 mt-1 flex-shrink-0">
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className="h-2.5 w-2.5 text-white" 
                        viewBox="0 0 20 20" 
                        fill="currentColor"
                      >
                        <path 
                          fillRule="evenodd" 
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                          clipRule="evenodd" 
                        />
                      </svg>
                    </div>
                    <span className="text-gray-300 text-sm">Access to all characters</span>
                  </li>
                  <li className="flex items-start">
                    <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center mr-3 mt-1 flex-shrink-0">
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className="h-2.5 w-2.5 text-white" 
                        viewBox="0 0 20 20" 
                        fill="currentColor"
                      >
                        <path 
                          fillRule="evenodd" 
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                          clipRule="evenodd" 
                        />
                      </svg>
                    </div>
                    <span className="text-gray-300 text-sm">Text & voice responses</span>
                  </li>
                  <li className="flex items-start">
                    <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center mr-3 mt-1 flex-shrink-0">
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className="h-2.5 w-2.5 text-white" 
                        viewBox="0 0 20 20" 
                        fill="currentColor"
                      >
                        <path 
                          fillRule="evenodd" 
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                          clipRule="evenodd" 
                        />
                      </svg>
                    </div>
                    <span className="text-gray-300 text-sm">Conversation memory</span>
                  </li>
                </ul>
              </CardContent>

              <CardFooter className="px-4 sm:px-6 pb-4 sm:pb-6 mt-auto relative z-10">
                <Button
                  disabled
                  className="w-full bg-gray-600 text-white font-medium py-2 sm:py-3 text-sm rounded-lg cursor-not-allowed opacity-75"
                  style={{ fontFamily: 'Shocka Serif, serif' }}
                >
                  Coming Soon
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-36 relative bg-black">
        <div className="container mx-auto px-4 relative z-10">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-20" style={{ fontFamily: 'Shocka Serif, serif' }}>
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-400">Frequently Asked Questions</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            <Card className="bg-gray-900/40 border border-gray-700/30 text-white hover:border-blue-500/30 transition-colors duration-300 p-2 backdrop-blur-sm">
              <CardHeader className="pb-2 pt-6">
                <CardTitle className="text-blue-400 text-xl">When will RealAnima AI launch?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 text-sm leading-relaxed">
                  We're working hard to bring you the best anime AI experience. Join our waitlist to be notified the moment we launch and get early access.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gray-900/40 border border-gray-700/30 text-white hover:border-purple-500/30 transition-colors duration-300 p-2 backdrop-blur-sm">
              <CardHeader className="pb-2 pt-6">
                <CardTitle className="text-purple-400 text-xl">What will RealAnima AI offer?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 text-sm leading-relaxed">
                  Experience authentic conversations with anime characters featuring voice responses, true personalities, and access to popular characters from your favorite series.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gray-900/40 border border-gray-700/30 text-white hover:border-cyan-500/30 transition-colors duration-300 p-2 backdrop-blur-sm">
              <CardHeader className="pb-2 pt-6">
                <CardTitle className="text-cyan-400 text-xl">How do I get early access?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 text-sm leading-relaxed">
                  Simply join our waitlist with your email address. You'll be among the first to know when we launch and get priority access to RealAnima AI.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gray-900/40 border border-gray-700/30 text-white hover:border-pink-500/30 transition-colors duration-300 p-2 backdrop-blur-sm">
              <CardHeader className="pb-2 pt-6">
                <CardTitle className="text-pink-400 text-xl">Is joining the waitlist free?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 text-sm leading-relaxed">
                  Yes! Joining our waitlist is completely free. You'll get notified when we launch and may receive special early access perks.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-40 relative overflow-hidden mt-20 bg-black">
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900/20 to-black/90"></div>
        <div className="absolute inset-0 opacity-5">
          <div className="grid-background"></div>
        </div>

        <div className="container mx-auto px-4 text-center relative z-10 max-w-4xl">
          <h2 className="text-3xl md:text-4xl font-bold mb-6" style={{ fontFamily: 'Shocka Serif, serif' }}>
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">Be Among the First!</span>
          </h2>
          <p className="text-lg text-gray-400 max-w-3xl mx-auto mb-10">
            Join our waitlist to get early access to RealAnima AI and be notified the moment we launch.
          </p>
          {submitted ? (
            <div className="max-w-2xl mx-auto text-center">
              <div className="text-green-400 text-xl font-medium mb-2">🎌 Sugoi! Welcome to the squad!</div>
              <p className="text-gray-400">Your waifu & husbando adventures are coming soon! We'll ping you when the magic begins ✨</p>
            </div>
          ) : (
            <form onSubmit={handleWaitlistSubmit} className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                required
                disabled={isSubmitting}
              />
              <Button 
                type="submit"
                size="lg" 
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white border-0 px-8 py-3 whitespace-nowrap"
                disabled={isSubmitting || !email.trim()}
              >
                {isSubmitting ? 'Joining...' : 'Join Waitlist'}
              </Button>
            </form>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-black py-16 relative border-t border-gray-800/30">
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900/10 to-transparent"></div>

        <div className="container mx-auto px-4 relative z-10 max-w-6xl">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="mb-6 md:mb-0">
              <div className="flex items-center mb-2">
                <Image
                  src="/logo.png"
                  alt="RealAnima Logo"
                  width={24}
                  height={24}
                  className="mr-2"
                />
                <h3 className="text-xl font-bold text-white">
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">RealAnima AI</span>
                </h3>
              </div>
              <p className="text-gray-400">© 2025 All rights reserved</p>
            </div>
            <div className="flex space-x-6">
              <a href="/terms" className="text-gray-400 hover:text-purple-400 transition-colors">Terms</a>
              <a href="/privacy" className="text-gray-400 hover:text-blue-400 transition-colors">Privacy</a>
              <a href="#" className="text-gray-400 hover:text-cyan-400 transition-colors">Support</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
