import { Logger, Injectable, Scope } from '@nestjs/common';
import { LoggerService, LogLevel } from '@nestjs/common';
import * as fs from 'fs';

@Injectable({ scope: Scope.TRANSIENT })
export class CustomLoggerService implements LoggerService {
/*
  error(message: string, trace: string) {
    // Add custom error handling logic here
//    super.error(message, trace);
  }
*/    
    log(message: string) {
    this.writeToFile('log', message);
    }

    error(message: string, trace?: string) {
    this.writeToFile('error', `${message} \n ${trace}`);
    }

    warn(message: string) {
    this.writeToFile('warn', message);
    }

    debug(message: string) {
        this.writeToFile('debug', message);
    }

    private writeToFile(level: LogLevel, message: string) {
    const log = `[${new Date().toISOString()}] [${level}] ${message}\n`;
    fs.appendFileSync('nestjs-app.log', log);
    }
}