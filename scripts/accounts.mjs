import "./env.mjs";
if (process.env.NODE_ENV === "production" || !process.env.DEMO_PASSWORD)
  throw Error("Local demo settings required.");
console.log(
  "Demo users: admin, tech1, tech2, requester1, requester2 @resolveit.example",
);
console.log("Local demo password:", process.env.DEMO_PASSWORD);
