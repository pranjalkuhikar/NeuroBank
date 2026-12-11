import app from "./src/app.js";
import { connectMQ } from "./src/broker/rabbit.js";
import { startTransitionConsumer } from "./src/broker/transitionConsumer.js";
import config from "./src/configs/config.js";
import connectDB from "./src/db/db.js";
import dns from "node:dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]);
const port = config.PORT;
const bootstrap = async () => {
  if (!config.ENABLE_MONGO_SERVICES) { console.log("Account service disabled. Set ENABLE_MONGO_SERVICES=true to enable the MongoDB microservices."); return; }
  await connectDB(); await connectMQ(); await startTransitionConsumer();
  app.listen(port, () => console.log(`Account service running at http://localhost:${port}`));
};
bootstrap().catch((error) => { console.error("Failed to start account service:", error); process.exit(1); });
