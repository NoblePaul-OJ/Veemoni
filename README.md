# Veemoni

Chat-based wallet MVP built with Next.js and Supabase.

## Features

- Conversational money transfers
- Wallet balance and recent receipts
- Trusted contacts panel
- Supabase persistence with local demo fallback
- Email auth with sign up, password reset, and a default demo login

## Setup

1. Copy `.env.local.example` to `.env.local` and add your Supabase values.
2. Run `npm install`.
3. Apply the SQL in `supabase/schema.sql` to your Supabase project.
4. Run `npm run dev`.

## Default Login

- Email: `demo@veemoni.app`
- Password: `Veemoni123!`

If the demo account does not exist yet, the `Use default login` action on the auth screen will try to create it automatically with the demo phone number `+2348000000000`.
