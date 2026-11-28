
import fs from "node:fs";
import path from "node:path";
import morgan from "morgan";

const __dirname = path.resolve();

export function attachRouterWithLogger(
    app,
    routerPath,
    router,
    logFileName
) {
    const logStream = fs.createWriteStream(
        path.join(__dirname, "./src/logs", logFileName),
        {
            flags: "a",
        }
    );

    app.use(
        routerPath,
        morgan("combined", { stream: logStream }),
        morgan("dev"),
        router
    );
}
