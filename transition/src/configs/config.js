import dotenv from "dotenv";
dotenv.config();
const _config = { PORT: process.env.PORT, NODE_ENV: process.env.NODE_ENV, MONGOURI: process.env.MONGOURI, ENABLE_MONGO_SERVICES: process.env.ENABLE_MONGO_SERVICES === "true", JWT_SECRET: process.env.JWT_SECRET, JWT_EXPIRE: process.env.JWT_EXPIRE, UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN, RABBITMQ_URL: process.env.RABBITMQ_URL, AUTH_SERVICE_URL: process.env.AUTH_SERVICE_URL || "http://localhost:3001" };
export default Object.freeze(_config);
