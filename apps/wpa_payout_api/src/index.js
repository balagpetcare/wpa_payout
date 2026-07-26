"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
app_1.app.listen({ port: 8080, host: '0.0.0.0' }, (err, address) => {
    if (err) {
        app_1.app.log.error(err);
        process.exit(1);
    }
    app_1.app.log.info(`Server listening at ${address}`);
});
