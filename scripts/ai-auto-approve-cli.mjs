#!/usr/bin/env node
import { runApproval } from './ai-auto-approve-run.mts';

runApproval(process.env)
  .then(console.log)
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
