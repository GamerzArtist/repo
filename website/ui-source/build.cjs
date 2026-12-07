const {buildSync}=require("esbuild");
const path=require("node:path");
buildSync({absWorkingDir:__dirname,entryPoints:["platform.jsx"],outfile:path.resolve(__dirname,"../site/vendor/arc-platform.js"),nodePaths:process.env.NODE_PATH?.split(path.delimiter)||[],bundle:true,minify:true,platform:"browser",jsx:"automatic",legalComments:"eof",define:{"process.env.NODE_ENV":'"production"'}});
