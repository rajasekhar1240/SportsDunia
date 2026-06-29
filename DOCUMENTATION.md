# SportsDunia - Badminton Match Management PWA

A modern, responsive, mobile-first Progressive Web Application for managing badminton players, matches, analytics, and leaderboards.

## Features

### 🎯 Core Features
- **Google Single Sign-On (SSO)** - Secure authentication via Google
- **Role-Based Access Control** - Admin, Organizer, and Player roles
- **Player Management** - Add, edit, and manage badminton players
- **Match Management** - Schedule, track, and analyze matches
- **Real-time Analytics** - Visualize match statistics and trends
- **Dynamic Leaderboard** - Track player ratings and rankings
- **User Profiles** - Personalized user information and settings

### 📱 Mobile-First Design
- **Bottom Navigation** - Easy access to all sections on mobile
- **Responsive Layout** - Seamlessly adapts to desktop and tablet
- **Progressive Enhancement** - Works online and offline
- **Native App Feel** - Installable on home screen

### 🚀 PWA Capabilities
- **Offline Support** - Service Worker caching strategy
- **Installable** - Add to home screen on mobile devices
- **Push-Ready** - Firebase Cloud Messaging integration (future)
- **Fast Loading** - Optimized Vite build

## Technology Stack

### Frontend
- **React 19** - UI library
- **TypeScript** - Type-safe development
- **Vite** - Lightning-fast build tool
- **React Router v6** - Client-side routing
- **Tailwind CSS** - Utility-first CSS framework
- **Shadcn/UI** - Accessible component library (via Radix UI)
- **React Hook Form** - Efficient form handling
- **Zod** - TypeScript-first schema validation
- **TanStack Query** - Data fetching and caching
- **Recharts** - React charting library
- **Framer Motion** - Animation library
- **Lucide Icons** - Beautiful icon library

### Backend
- **Firebase Authentication** - Google SSO
- **Cloud Firestore** - Real-time database
- **Firebase Storage** - File storage
- **Firebase Hosting** - Deployment

## Project Structure

```
my-react-app/
├── public/
│   ├── manifest.json          # PWA manifest
│   ├── sw.ts                  # Service Worker
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── ui/               # Reusable UI components
│   │   ├── Sidebar.tsx       # Desktop sidebar navigation
│   │   └── BottomNavigation.tsx # Mobile bottom navigation
│   ├── context/
│   │   └── AuthContext.tsx   # Authentication context
│   ├── hooks/                # Custom React hooks
│   ├── lib/
│   │   └── firebase.ts       # Firebase configuration
│   ├── pages/
│   │   ├── Home.tsx
│   │   ├── Players.tsx
│   │   ├── Matches.tsx
│   │   ├── Analytics.tsx
│   │   ├── Leaderboard.tsx
│   │   ├── Profile.tsx
│   │   ├── Login.tsx
│   │   └── AccessDenied.tsx
│   ├── types/
│   │   └── index.ts          # TypeScript type definitions
│   ├── App.jsx               # Main App component
│   ├── main.jsx              # Entry point
│   └── index.css             # Global styles (Tailwind)
├── index.html
├── vite.config.js            # Vite configuration
├── tailwind.config.js        # Tailwind CSS configuration
├── tsconfig.json             # TypeScript configuration
├── package.json
└── README.md
```

## Getting Started

### Prerequisites
- Node.js 18+ and npm

### Installation

1. **Install dependencies**
```bash
cd my-react-app
npm install
```

2. **Start development server**
```bash
npm run dev
```

The application will be available at `http://localhost:5173`

### Build for Production

```bash
npm run build
```

This creates an optimized production build in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

## Firebase Setup

The application uses Firebase for authentication and data storage. The Firebase configuration is already included in [src/lib/firebase.ts](src/lib/firebase.ts).

### AllowedUsers Collection

To control access, create an `AllowedUsers` collection in Firestore with the following structure:

```
AllowedUsers (Collection)
├── rajasekhar.paati@gmail.com (Document)
│   ├── email: "rajasekhar.paati@gmail.com"
│   ├── role: "Admin"
│   ├── status: "active"
│   └── createdAt: timestamp
```

**Fields:**
- `email` (string) - User's email address
- `role` (string) - One of: "Admin", "Organizer", "Player"
- `status` (string) - One of: "active", "inactive", "suspended"
- `createdAt` (timestamp) - Creation date

### Authentication Flow

1. User clicks "Sign in with Google"
2. Google login popup opens
3. After authentication, the system checks the AllowedUsers collection
4. If the email is not found or status is not "active", user sees "Access Denied"
5. If authorized, user is redirected to the home page

## Authentication & Authorization

### Google SSO
- No anonymous login
- No email/password login
- Google login required

### Roles
1. **Admin** - Full access to all features including user management
2. **Organizer** - Can manage matches and players
3. **Player** - Can view leaderboard and personal stats

## Pages

### 🏠 Home
- Dashboard with quick stats
- Recent match activity
- Quick action cards for navigation

### 👥 Players
- View all players with ratings
- Search and filter players
- Add new players
- View player statistics (wins/losses)

### 🏸 Matches
- Schedule new matches
- Track match results
- View match history
- Filter matches by player or date

### 📊 Analytics
- Weekly activity charts
- Player rating trends
- Match statistics
- Performance metrics

### 🏆 Leaderboard
- Top-ranked players
- Win rates and ratings
- Sortable by different metrics
- Medal badges for top 3

### 👤 Profile
- User account information
- Role and status display
- Sign out option

## Development

### Hot Module Replacement (HMR)
Changes are automatically reflected in the browser during development.

### Linting
```bash
npm run lint
```

### Type Checking
TypeScript is configured for strict type checking. Run your IDE's type checker or use:
```bash
npx tsc --noEmit
```

## PWA Features

### Installation
The app is installable on:
- Android (Chrome, Edge, Samsung Internet)
- iOS 16.4+ (Safari)
- Windows (Chrome, Edge)
- macOS (Chrome)

### Service Worker
- Caches essential files on first load
- Provides offline fallback
- Updates cache on subsequent visits

### Offline Support
Currently, the app supports:
- Viewing cached pages
- Accessing previously loaded data

Future updates will include:
- Offline data synchronization
- Queue for background sync

## Deployment

### Firebase Hosting

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Deploy
firebase deploy
```

### Configuration
Update `firebase.json` with your deployment settings.

## Environment Variables

Create a `.env.local` file if you need to override Firebase config:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id
```

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Samsung Internet 14+

## Performance Optimizations

- **Lazy Loading** - Page components loaded on demand
- **Code Splitting** - Vite automatically splits code by route
- **Image Optimization** - Consider using next-image for production
- **Caching** - Service Worker caches static assets
- **Minification** - Vite minifies production builds

## Future Enhancements

- [ ] Push notifications (Firebase Cloud Messaging)
- [ ] Offline data synchronization
- [ ] Advanced match statistics
- [ ] Tournament management
- [ ] Mobile app (React Native)
- [ ] Dark mode
- [ ] Multi-language support
- [ ] Social sharing features

## Troubleshooting

### Service Worker not registering
- Check browser console for errors
- Ensure HTTPS is used in production
- Clear browser cache and reload

### Firebase not connecting
- Verify Firebase config in [src/lib/firebase.ts](src/lib/firebase.ts)
- Check Firestore security rules
- Ensure AllowedUsers collection exists

### Tailwind CSS not working
- Run `npm run dev` again
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`
- Check that `index.css` has `@tailwind` directives

## License

This project is licensed under the MIT License.

## Support

For issues and questions, please refer to the documentation or create an issue in the repository.

## Admin Details

**Admin Email:** rajasekhar.paati@gmail.com

Make sure to add this email to the AllowedUsers collection with "Admin" role in Firebase Firestore to access the application.
