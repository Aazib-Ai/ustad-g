# Ustad G — Design System & UI Direction

## 1. Brand Overview

Ustad G is a premium mobile-first service booking app for the informal economy. It helps users find trusted local service providers such as AC technicians, electricians, plumbers, tutors, beauticians, cleaners, carpenters, and mechanics.

The app should feel simple, warm, trustworthy, and easy to use. It should not look like a complex AI dashboard. AI should feel quietly integrated into the experience through chat, voice, smart booking, provider matching, trust score, and workflow trace.

## 2. Design Personality

Ustad G should feel:

- Premium
- Friendly
- Trustworthy
- Clean
- Warm
- Mobile-first
- Service-marketplace focused
- Apple-style minimal
- Easy for non-technical users
- Suitable for Urdu / Roman Urdu / English users

The design should feel like a polished consumer home-services app, not a futuristic AI tool.

## 3. Visual Style

Use a soft premium home-services marketplace style.

Reference direction:

- Warm cream backgrounds
- White rounded cards
- Black typography
- Parrot-yellow accent
- Large rounded mobile cards
- Friendly service illustrations
- Clean Apple-style spacing
- Simple icons
- Smooth shadows
- Minimal text
- Strong visual hierarchy

Avoid:

- Blue AI theme
- Neon colors
- Sci-fi glow
- Complex dashboards
- Overloaded screens
- Harsh gradients
- Generic SaaS UI
- Too much text on one screen

## 4. Color Palette

### Primary Colors

```css
--color-black: #0B0B0B;
--color-charcoal: #151515;
--color-parrot-yellow: #DFFF00;
--color-yellow-soft: #F1FF66;
--color-cream: #F7F4EC;
--color-card: #FFFFFF;
--color-border: #E8E4DA;
--color-text-primary: #0B0B0B;
--color-text-secondary: #6B6B6B;
--color-text-muted: #9A9A9A;

## Status Colors

--color-success: #DFFF00;
--color-warning: #FFB020;
--color-error: #FF4D4F;
--color-info: #111111;

## 5. Usage Rules for Colors

Use black for:

Primary text
Main CTA buttons
Navigation icons
Important headings
Brand identity

Use parrot-yellow for:

Selected states
Mic button
Active tab
Status highlights
Trust badges
Recommended provider border
Timeline dots
Success checkmarks
Small accent icons

Use warm cream for:

App background
Screen base
Large empty areas
Soft visual sections

Use white for:

Cards
Input fields
Modal surfaces
Booking cards
Provider cards

## 6. Typography

Use a modern, clean sans-serif font.

Recommended fonts:

Inter
SF Pro style
Plus Jakarta Sans
Manrope

## Type Scale

Display Title: 32–36px, Bold
Screen Title: 24–28px, Bold
Section Title: 18–20px, SemiBold
Card Title: 15–17px, SemiBold
Body Text: 14–16px, Regular
Small Text: 12–13px, Regular
Caption: 11–12px, Medium

## 7. Layout Principles

All screens must follow mobile-first spacing.

### Spacing Scale

4px
8px
12px
16px
20px
24px
32px
40px

### Layout Rules

Use generous padding.
Keep screens breathable.
Do not overload one screen.
Use rounded cards for every major section.
Keep touch targets at least 44px high.
Use sticky bottom actions where needed.
Bottom navigation must remain clean and simple.
Keep content aligned left.
Use one clear primary CTA per screen.

## 8. Border Radius

Small radius: 10px
Medium radius: 16px
Large radius: 22px
Extra large radius: 28px
Full pill radius: 999px

Use large rounded corners for:

Service cards
Provider cards
Booking cards
Chat cards
Promo cards
Input fields

## 9. Shadow Style

Use very subtle shadows only.

box-shadow: 0px 8px 24px rgba(0, 0, 0, 0.06);

Avoid heavy shadows, strong glows, and unrealistic effects.

## 10. Icon Style

Icons should be:

Minimal
Rounded
Line-based
Friendly
Consistent stroke width
Black or parrot-yellow

Recommended icon style:

Lucide icons
Phosphor icons
Remix icons

Do not mix multiple icon styles.

##  11. Logo Direction

Logo name:

Ustad G

Logo theme:

Black wordmark
Parrot-yellow “G”
App icon using U + G monogram
Integrated checkmark
Trust and service feeling
Rounded-square app icon

Logo should feel:

Premium
Simple
Trustworthy
Mobile-friendly
Scalable

Do not make the logo overly AI-themed.

## 12. Core Screens

## 12.1 Welcome / Splash Screen

Purpose:

Introduce the app and build trust.

Content:

Trusted Ustads
For Every Home
Need

Visual:

3D-style home-service illustration
House
Toolbox
Helmet
Wrench
Paint roller
AC service elements

CTA:

Get Started

Design:

Warm cream background
Large black typography
Central service illustration
Black rounded CTA button

## 12.2 Home Screen

Purpose:

Main entry point for service request.

Required elements:

Ustad G logo
Location selector
Notification icon
Natural language request bar
Parrot-yellow mic button
AI Chat shortcut
Voice shortcut
Promo / trust card
Categories grid
Nearby top providers
Bottom navigation

Request example:

Mujhe kal subah G-13 mein AC technician chahiye

Categories:

AC Technician
Electrician
Plumber
Tutor
Beautician
Cleaner
Carpenter
Mechanic

Design:

Cream background
White input card
Yellow mic button
White category cards
Black CTA buttons
Clean spacing

## 12.3 AI Chat / Voice Screen

Purpose:

Let users talk to Ustad G through chat or voice.

Required elements:

Chat messages
AI task progress cards
Voice waveform
Mic control
Mute button
End button
Speaker button
Smart action chips

Chat example:

User:
Mujhe kal subah G-13 mein AC technician chahiye

AI:
Bilkul, main aapke liye best AC technician dhoondh raha hoon.

Task cards:

Understanding request
Resolving location
Searching providers
Ranking by trust score
Best match found

Voice transcript:

AI: Aapko kis time technician chahiye?
User: Kal subah 9 baje ke aas paas.
AI: Theek hai, main arrange karta hoon.

Design:

White chat cards
Yellow user bubbles
Soft waveform
Large yellow mic button
No sci-fi orb
No neon glow

## 12.4 Provider Matching Screen

Purpose:

Show the best providers ranked by AI workflow.

Required elements:

Recommended provider card
Provider avatar
Rating
Distance
Availability
Trust score
Jobs completed
Price preview
Ranking reason

Example provider:

CoolTech AC Services
Rating: 4.9
Distance: 0.6 km
Availability: Tomorrow 9:00 AM
Trust Score: 98/100
Price: From PKR 1200

Design:

Recommended card with yellow border
Other providers in simple white cards
Trust score aligned clearly
Keep comparison easy to scan

## 12.5 Provider Detail / Booking Screen

Purpose:

Allow user to choose service, date, time, and book provider.

Required elements:

Provider profile
Rating
Jobs completed
Verified badge
Services
Date picker
Time picker
Total price
Book Now button

Service cards:

AC Repair
AC Gas Refill
AC Installation

Design:

Selected service uses parrot-yellow outline
Selected time uses parrot-yellow fill
Bottom Book Now button is black
Price is clear and visible

## 12.6 Booking Confirmation Screen

Purpose:

Show success after booking.

Required elements:

Large parrot-yellow success check
Booking Confirmed heading
Provider card
Service type
Date/time
Location
Booking ID
Reminder
View Booking button
Go Home button

Design:

Warm success state
White booking summary card
Yellow checkmark
Black CTA button

## 12.7 Bookings Screen

Purpose:

Show upcoming, completed, and cancelled bookings.

Required elements:

Tabs: Upcoming, Completed, Cancelled
Booking cards
Status badges
View Details button
Trace button
Bottom navigation

Booking card content:

Provider name
Service type
Date/time
Location
Status
Booking ID

Design:

White cards
Yellow active tab
Green confirmed badge
Orange pending badge
Black Trace button

## 12.8 Profile Screen

Purpose:

Show user account and settings.

Required elements:

User card
Name
Role
Location
Loyalty/trust badge
Settings list
Logout

Settings:

Personal Information
Saved Locations
Language
Notifications
Privacy
Help
Logout

Design:

White profile card
Yellow loyalty card
Simple list rows
Minimal icons
Red logout text

## 12.9 Agent Trace Screen

Purpose:

Show transparent agentic workflow.

Required elements:

Session ID
Completed status
Timeline
Agent steps
Tool usage
Decision reasons

Timeline:

Intent Parsed
Location Resolved
Providers Found
Ranked Options
Booking Created
Reminder Scheduled

Design:

White timeline cards
Parrot-yellow timeline dots
Clean technical summaries
Expandable details if needed

## 13. Bottom Navigation

Main tabs:

Home
Bookings
Chat
Profile

Optional center action:

New Request

Rules:

Active tab uses parrot-yellow.
Inactive tabs use black/gray.
Bottom navigation should be clean and minimal.
Do not use too many tabs.

## 14. Button System

Primary Button

Use for main CTA.

Style:

background: #0B0B0B;
color: #FFFFFF;
border-radius: 999px;
height: 52px;

Examples:

Get Started
Find Ustad
Book Now
Confirm & Find Ustad
Secondary Button

Style:

background: #FFFFFF;
color: #0B0B0B;
border: 1px solid #E8E4DA;
border-radius: 999px;
Accent Button

Use parrot-yellow for small actions.

background: #DFFF00;
color: #0B0B0B;
border-radius: 999px;

Examples:

Mic button
Selected chip
Active tab
Trust badge

## 15. Card System

Cards should be:

background: #FFFFFF;
border-radius: 20px;
border: 1px solid #E8E4DA;
padding: 16px;

Card types:

Service category card
Provider card
Booking card
Profile card
AI task card
Timeline card
Promo card

## 16. AI Design Rules

AI should feel helpful, not overwhelming.

AI visual style:

Small sparkle icon
Task progress cards
Voice waveform
Chat bubbles
Trace timeline

Avoid:

Robot face overload
Futuristic dashboards
Neon gradients
Complicated charts
Too much technical language
## 17. Voice Agent Design Rules

Voice screen should feel calm and human.

Use:

Large mic button
Minimal waveform
Transcript bubbles
Simple controls
Soft yellow accent

Avoid:

Large glowing sci-fi orb
Dark futuristic interface
Overly technical labels

## 18. Accessibility

Rules:

Text must be readable.
Use high contrast between text and background.
Touch targets should be at least 44px.
Avoid tiny text.
Do not rely only on color for status.
Use icons plus labels.
Keep layout usable on small screens.

## 19. Image / Illustration Style

Use friendly 3D-style service visuals sparingly.

Good visuals:

Home repair tools
Provider avatar
AC unit
Plug
Faucet
Broom
Toolbox
Helmet
House

Style:

Soft
Warm
Friendly
Premium
Not cartoonish

## 20. Design Goal

The final Ustad G app should look like:

A premium, friendly, Apple-style home-services marketplace app powered by agentic AI in the background.

It should not look like:

A generic AI chatbot app
A complex admin dashboard
A blue SaaS product
A neon futuristic assistant