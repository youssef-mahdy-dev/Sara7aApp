import dotenv from "dotenv"
import chalk from "chalk";
dotenv.config({path:"./src/config/.env.dev"})


import express from "express";
import bootstrap from "./src/app.controller.js";




const app = express();
const port = 3000;

await bootstrap(app, express);

app.listen(port, () => {
console.log(
  chalk.bgGreen(
    chalk.black(`Server is running http://localhost:${port}`)
  )
);});