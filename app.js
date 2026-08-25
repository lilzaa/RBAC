const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const hpp = require('hpp');
const morgan = require('morgan');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const expressMongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');
const path = require('path');

const env = require('./config/env');
const { limiter } = require('./middlewares/rateLimit');
const { notFound, globalErrorHandler } = require('./middlewares/error');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const resourceRoutes = require('./routes/resourceRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

// Trust proxy (for deployment behind a reverse proxy / HTTPS).
app.set('trust proxy', 1);

// Security headers.
app.use(helmet());

// CORS: restrict to client URL.
app.use(
  cors({
    origin: env.clientUrl,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  }),
);

// Body parsing.
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Sanitization & hardening.
app.use(expressMongoSanitize());
app.use(xss());
app.use(hpp());

// Compression + logging.
app.use(compression());
if (env.isDev) app.use(morgan('dev'));

// Rate limiting (global).
app.use('/api', limiter);

// Swagger docs at /api/docs.
const swaggerDoc = YAML.load(path.join(__dirname, 'docs', 'openapi.yaml'));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDoc));

// Health check.
app.get('/health', (_req, res) =>
  res.json({ success: true, statusCode: 200, message: 'OK', data: { status: 'up' } }),
);

// Routes.
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/admin', adminRoutes);

// 404 + global error handler (must be last).
app.use(notFound);
app.use(globalErrorHandler);

module.exports = app;
