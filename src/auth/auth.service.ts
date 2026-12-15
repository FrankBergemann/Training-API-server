import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, timingSafeEqual } from 'crypto';
import { StaffService } from './staff/staff.service';
import { StaffDto } from './staff/staffDto';
import { JwtService } from '@nestjs/jwt';
import { EncryptionService } from '../../utils/encryption/encryption.service';
import { AppLogger } from '../../utils/logging/custom.logger';
import { AccessTokenDto } from './dto/access-token.dto';

@Injectable()
export class AuthService {
    private readonly logger = new AppLogger(AuthService.name);

    constructor(
        private staffService: StaffService,
        private jwtService: JwtService,
        private encryptionService: EncryptionService,
    ) {}

    async signIn(staffname: string, pass: string): Promise<AccessTokenDto> {
        // Staff names are credentials (API_USER): logged by staffId only
        try {
            let name: string;
            let passw: string;

            try {
                name = this.encryptionService.decrypt(staffname);
                passw = this.encryptionService.decrypt(pass);
            } catch {
                throw new UnauthorizedException('staff name or password cannot be decrypted');
            }
            const staffDto : StaffDto | undefined = await this.staffService.findOne( name );

            if ( !name || !passw || !staffDto || !sameSecret(staffDto.password, passw) ) {
                throw new UnauthorizedException('unknown staff name or wrong password');
            }

            const payload = { sub: staffDto.staffId, username: staffDto.staffname };
            const access_token = this.jwtService.sign(payload);
            this.logger.info(`Staff ${staffDto.staffId} signed in`);
            return {
                access_token: access_token //await this.jwtService.signAsync(payload),
            };
        } catch (error) {
            // The client only gets a generic 401, the reason is logged
            if (error instanceof UnauthorizedException) {
                this.logger.warn(`Sign-in rejected: ${error.message}`);
            } else {
                const err = error instanceof Error ? error : new Error(String(error));
                this.logger.error(`Sign-in failed: ${err.message}`, err.stack);
            }
            throw new UnauthorizedException();
        }
    }
}

// Constant-time comparison, so the response time doesn't reveal how much of the password matched.
// Hashing first gives both buffers the same length, as timingSafeEqual requires.
function sameSecret(expected: string, actual: string): boolean {
    const hash = (value: string) => createHash('sha256').update(value).digest();
    return timingSafeEqual(hash(expected), hash(actual));
}
