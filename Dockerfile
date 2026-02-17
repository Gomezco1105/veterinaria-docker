FROM node:20-bookworm-slim

WORKDIR /app

# Instalar openssl (y certificados)
RUN apt-get update && apt-get install -y openssl ca-certificates && rm -rf /var/lib/apt/lists/*

# Copiar package y instalar deps
COPY package*.json ./
RUN npm install

# Copiar el resto del proyecto
COPY . .

# Generar prisma client dentro del contenedor
RUN npx prisma generate

EXPOSE 3000
CMD ["npm", "run", "dev"]
