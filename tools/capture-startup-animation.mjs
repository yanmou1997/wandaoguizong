import {verifyStartupPresentation} from './test-startup-presentation.mjs';

await verifyStartupPresentation({recordVideo:process.argv.includes('--video')});
