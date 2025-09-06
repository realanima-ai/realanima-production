# Overview

RealAnima AI is a modern anime character chat application that enables users to have both text and voice conversations with anime characters. The application uses AI services to generate character responses and supports real-time voice interactions. It features a subscription-based model with different tiers, user authentication, and a credit system for managing message usage.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: Next.js 14+ with App Router and React 19
- **Styling**: Tailwind CSS with custom animations and gradients
- **UI Components**: shadcn/ui component library with custom modal and card components
- **Authentication**: Firebase Authentication with Google OAuth provider
- **State Management**: React Context API for auth state, local state for component-level data
- **Real-time Features**: WebSocket connections for voice transcription and TTS

## Backend Architecture
- **API Layer**: Next.js API Routes for server-side logic
- **Database**: Firebase Firestore for user data, subscriptions, and conversation storage
- **Authentication**: Firebase Admin SDK for token verification and user management
- **Session Management**: HTTP-only cookies for session persistence
- **Middleware**: Custom Next.js middleware for route protection and authentication

## Data Storage Solutions
- **Primary Database**: Firebase Firestore with collections for users, conversations, and subscriptions
- **User Data Schema**: Includes plan management, credit tracking, subscription details, and message history
- **Conversation Storage**: Character-based chat histories with message threading
- **Subscription Management**: PayPal subscription data synchronized with Firebase

## Authentication and Authorization
- **Primary Auth**: Firebase Authentication with Google OAuth
- **Session Handling**: Custom session management with secure HTTP-only cookies
- **Route Protection**: Middleware-based authentication for protected routes
- **Token Verification**: Firebase Admin SDK for server-side token validation
- **User Profile Management**: Integrated profile system with plan-based access control

## External Service Integrations
- **AI Chat**: Google Gemini AI for character response generation with character-specific contexts
- **Voice Services**: Fish.Audio for both Text-to-Speech (TTS) and Automatic Speech Recognition (ASR)
- **Payment Processing**: PayPal subscription system with webhook handling for recurring billing
- **Email Service**: Nodemailer with Gmail for verification emails and notifications

## Key Architectural Decisions

### Dual Credit System Design
- **Free Pool**: Daily renewable credits for non-paying users
- **Paid Pool**: Persistent credits from purchases, consumed after free credits
- **Reset Logic**: Automated daily reset service with plan-based credit allocation

### Voice Integration Strategy
- **Real-time Processing**: WebSocket-based voice transcription with Fish.Audio ASR
- **Character Voice Mapping**: Pre-configured voice IDs for each anime character
- **Audio Streaming**: Optimized audio delivery with caching for better performance

### Subscription Architecture
- **PayPal Integration**: Direct PayPal subscription API with plan management
- **Smart Caching**: Intelligent caching of subscription data with periodic PayPal synchronization
- **Billing Automation**: Automated recurring billing checks with credit allocation

### Performance Optimizations
- **Service Singletons**: Cached AI and voice service instances to reduce initialization overhead
- **Client-Side Caching**: Strategic caching of user data and subscription information
- **Lazy Loading**: Suspense-wrapped components for better initial load times

# External Dependencies

## AI and Voice Services
- **Google Gemini AI**: Character response generation with safety settings disabled for anime roleplay
- **Fish.Audio SDK**: Text-to-Speech and Speech-to-Text services with WebSocket support
- **Voice Processing**: Real-time audio transcription and voice synthesis

## Payment and Subscription Services
- **PayPal API**: Subscription management, billing, and payment processing
- **PayPal React Components**: Client-side PayPal integration for subscription flows
- **Webhook Processing**: PayPal webhook handling for subscription lifecycle events

## Database and Authentication
- **Firebase Authentication**: User authentication with Google OAuth
- **Firebase Firestore**: NoSQL document database for user and application data
- **Firebase Admin SDK**: Server-side Firebase operations and user management

## Email and Communication
- **Nodemailer**: Email service for user verification and notifications
- **Gmail SMTP**: Email delivery service for account-related communications

## Development and Deployment
- **Next.js**: React framework with server-side rendering and API routes
- **Tailwind CSS**: Utility-first CSS framework with custom configurations
- **TypeScript**: Type safety across the entire application stack
- **Vercel**: Deployment platform optimized for Next.js applications

## Utility Libraries
- **Axios**: HTTP client for external API calls
- **UUID/Nanoid**: Unique identifier generation for conversations and sessions
- **Mongoose**: Optional MongoDB integration (currently using Firebase)
- **React Toastify**: User notification system for feedback and alerts