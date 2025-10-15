RentEasy is a full-stack car rental platform with separate folders for the backend, frontend, and admin panel.

## Folder Structure

- `backend/` - Node.js/Express/NestJS backend API
- `frontoffice/` - User-facing frontend (e.g., React, Angular, etc.)
- `admin_panel/` - Admin dashboard for managing cars, bookings, and users

## Features

- User registration and authentication
- Car browsing and booking
- Payment integration (Stripe)
- Admin management dashboard

## Getting Started

### Prerequisites

- Node.js & npm
- (Optional) Yarn
- MongoDB or other database (specify which!)

### Installation

Clone the repository:
```bash
git clone https://github.com/Ivy0506/RentEasy.git
cd RentEasy
```

#### Backend
```bash
cd backend
npm install
# or yarn install
npm run start
```

#### Frontend
```bash
cd ../frontoffice
npm install
npm start
```

#### Admin Panel
```bash
cd ../admin_panel
npm install
npm start
```

### Environment Variables

Create a `.env` file in each folder and add required keys:
```
# Example for backend/.env
STRIPE_SECRET_KEY=your_stripe_secret
DB_URL=your_database_url
...
```

## API Reference

See [`backend/README.md`](backend/README.md) for endpoint documentation.

## Contributing

Pull requests are welcome! For major changes, please open an issue first.

## License

[MIT](LICENSE)
