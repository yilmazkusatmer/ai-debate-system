FROM node:18-alpine

WORKDIR /app

# Copy everything
COPY . .

# Install all dependencies
RUN npm install
RUN cd src/client && npm install

# Expose port
EXPOSE 3001

# Start in development mode (like npm run dev)
CMD ["npm", "run", "dev"]