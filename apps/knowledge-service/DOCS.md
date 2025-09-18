# Knowledge Service Documentation

Welcome to the Knowledge Service documentation. This comprehensive guide covers everything you need to know about the AI-powered knowledge indexing and search service.

## 📚 Documentation Index

### Getting Started
- **[README.md](./README.md)** - Main documentation with overview, features, and quick start guide
- **[API.md](./API.md)** - Complete API reference with endpoints, examples, and SDKs
- **[DEVELOPMENT.md](./DEVELOPMENT.md)** - Development setup, workflow, and contributing guidelines

### Deployment & Operations
- **[DEPLOYMENT.md](./DEPLOYMENT.md)** - Production deployment guide for various platforms
- **[TROUBLESHOOTING.md](./TROUBLESHOOTING.md)** - Common issues, debugging, and recovery procedures

## 🚀 Quick Start

### 1. Installation
```bash
cd apps/knowledge-service
npm install
```

### 2. Environment Setup
```bash
cp .env.example .env.local
# Edit .env.local with your credentials
```

### 3. Database Setup
```bash
npx prisma generate
npx prisma db push
```

### 4. Start Development
```bash
npm run dev
npx trigger.dev@beta dev
```

## 🏗️ Architecture Overview

The Knowledge Service is built with a modern, scalable architecture:

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Next.js App   │    │  Trigger.dev    │    │   Supabase      │
│                 │    │                 │    │                 │
│  - Dashboard    │───▶│  - Background   │───▶│  - PostgreSQL   │
│  - API Routes   │    │    Jobs         │    │  - Vector Store │
│  - Auth         │    │  - Scheduling   │    │  - RPC Functions│
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Firecrawl     │    │  Gentic.in      │    │    OpenAI       │
│                 │    │                 │    │                 │
│  - Web Crawling │    │  - Content      │    │  - Embeddings   │
│  - URL Discovery│    │    Scraping     │    │  - Text         │
│  - Link Analysis│    │  - Markdown     │    │    Processing   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🔧 Core Features

### Multi-Tenant Architecture
- Complete tenant isolation with `tenantId` scoping
- Secure data separation between customers
- Scalable for multiple organizations

### Automated Website Discovery
- Uses Firecrawl to discover all pages on a website
- Intelligent URL filtering and deduplication
- Configurable crawling limits and rules

### Background Processing
- Reliable job processing with Trigger.dev
- Automatic retry mechanisms
- Real-time job monitoring and logging

### Vector Search
- OpenAI embeddings for semantic search
- Supabase vector database for storage
- Configurable chunk sizes and overlap

### Real-time Dashboard
- Material-UI based interface
- Live status updates
- Bulk operations and management

## 📖 API Reference

### Websites
- `POST /api/websites` - Create and index new website
- `GET /api/websites` - List websites for tenant
- `POST /api/websites/{id}/reindex` - Re-index entire website

### URLs
- `PATCH /api/urls/{id}/toggle` - Enable/disable URL indexing
- `POST /api/urls/{id}/reindex` - Re-index single URL

### Webhooks
- `POST /api/trigger` - Trigger.dev webhook endpoint

## 🔄 Background Jobs

### Website Indexing (`index-website`)
1. Discovers URLs using Firecrawl
2. Stores discovered URLs in database
3. Triggers individual URL processing jobs

### URL Processing (`process-single-url`)
1. Scrapes content using Gentic.in API
2. Splits content into chunks using LangChain
3. Creates embeddings using OpenAI
4. Stores in Supabase vector database

### Weekly Rescan (`weekly-rescan`)
1. Discovers new URLs on existing websites
2. Triggers processing for new URLs

## 🗄️ Database Schema

### Core Tables
- **Website** - Website information and tenant association
- **DiscoveredUrl** - Individual URLs with indexing status
- **Document** - Content chunks with vector embeddings

### Key Features
- Multi-tenant isolation
- Proper indexing for performance
- Vector support for semantic search
- Audit trails and timestamps

## 🚀 Deployment Options

### Vercel (Recommended)
- Easy deployment and scaling
- Built-in CDN and edge functions
- Automatic HTTPS and domain management

### Docker
- Containerized deployment
- Easy scaling and orchestration
- Consistent across environments

### Cloud Providers
- AWS, GCP, Azure support
- Custom infrastructure setup
- Enterprise-grade security

## 🔍 Monitoring & Debugging

### Application Monitoring
- Health check endpoints
- Performance metrics
- Error tracking and alerting

### Database Monitoring
- Query performance analysis
- Connection pooling
- Storage utilization

### Background Job Monitoring
- Trigger.dev dashboard
- Job execution logs
- Retry and failure analysis

## 🛡️ Security

### Multi-tenancy
- Complete data isolation
- Tenant-scoped queries
- Secure API endpoints

### Authentication
- JWT token validation
- Session management
- Role-based access control

### Data Protection
- Encrypted connections
- Secure secret management
- Input validation and sanitization

## 📈 Performance

### Database Optimization
- Strategic indexing
- Query optimization
- Connection pooling

### Caching
- Response caching
- Database query caching
- CDN integration

### Background Processing
- Job queuing and batching
- Resource management
- Scalable worker processes

## 🔧 Development

### Local Setup
- Docker Compose for dependencies
- Hot reloading for development
- Integrated debugging tools

### Testing
- Unit tests for core functionality
- Integration tests for APIs
- End-to-end tests for workflows

### Code Quality
- TypeScript for type safety
- ESLint for code quality
- Prettier for code formatting

## 🤝 Contributing

### Getting Started
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

### Code Standards
- Follow TypeScript best practices
- Write comprehensive tests
- Update documentation
- Use conventional commits

## 📞 Support

### Documentation
- Check this documentation first
- Search for existing issues
- Review troubleshooting guide

### Community
- GitHub Discussions
- Discord community
- Stack Overflow

### Professional Support
- Enterprise support available
- Custom development services
- Training and consulting

## 📋 Changelog

### Version 1.0.0
- Initial release
- Multi-tenant architecture
- Website indexing and URL processing
- Background job processing
- RESTful API endpoints
- Dashboard interface
- Vector search capabilities

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) - React framework
- [Trigger.dev](https://trigger.dev/) - Background job processing
- [Firecrawl](https://firecrawl.dev/) - Web crawling
- [Supabase](https://supabase.com/) - Database and vector storage
- [OpenAI](https://openai.com/) - AI embeddings
- [Material-UI](https://mui.com/) - UI components

---

## 📚 Additional Resources

### External Documentation
- [Next.js Documentation](https://nextjs.org/docs)
- [Trigger.dev Documentation](https://trigger.dev/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [OpenAI API Documentation](https://platform.openai.com/docs)

### Tools and Services
- [Prisma Studio](https://www.prisma.io/studio)
- [Trigger.dev Dashboard](https://cloud.trigger.dev)
- [Supabase Dashboard](https://supabase.com/dashboard)
- [Vercel Dashboard](https://vercel.com/dashboard)

### Community
- [Next.js Discord](https://discord.gg/nextjs)
- [Trigger.dev Discord](https://discord.gg/trigger-dev)
- [Supabase Discord](https://discord.gg/supabase)
- [Prisma Discord](https://discord.gg/prisma)

---

**Built with ❤️ using Next.js, Trigger.dev, Firecrawl, and Supabase**

For questions or support, please create an issue in the repository or contact the development team.

---

**Last Updated:** 2024-01-15  
**Version:** 1.0.0
