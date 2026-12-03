import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, timingSafeEqual } from 'crypto';
import { StaffService } from './staff/staff.service';
import { StaffDto } from './staff/staffDto';
import { JwtService } from '@nestjs/jwt';
import { EncryptionService } from '../../utils/encryption/encryption.service';
import { Logger } from '@nestjs/common';
import { CustomLogger } from '../../utils/logging/custom.logger';
import { AccessTokenDto } from './dto/access-token.dto';

@Injectable()
export class AuthService {
    // Auth service implementation

    constructor(
        private staffService: StaffService,
        private jwtService: JwtService,
        private encryptionService: EncryptionService,
        private logger: CustomLogger
    ) {

//        console.log('AuthService initialized jwtService:', jwtService);
    }

    async signIn(staffname: string, pass: string): Promise<AccessTokenDto> {
        this.logger.log(`AuthService signIn called with staffname: ${staffname}`);
        try {
            let name: string;
            let passw: string;

            try {
                name = this.encryptionService.decrypt(staffname);
                passw = this.encryptionService.decrypt(pass);
            } catch (error) {

                this.logger.error('Decryption failed for staffname or password:' + error);
                throw new UnauthorizedException();
            }
            this.logger.debug(`AuthService signIn called with staffname: ${name}`);
            const staffDto : StaffDto | undefined = await this.staffService.findOne( name );

            if ( !name || !passw || !staffDto || !sameSecret(staffDto.password, passw) ) {
                throw new UnauthorizedException();
            }

            this.logger.debug('AuthService signIn successful for:' + staffDto.staffname);

            const payload = { sub: staffDto.staffId, username: staffDto.staffname };
            this.logger.debug('JWT Payload:' + payload);
            const access_token = this.jwtService.sign(payload);
            return {
                access_token: access_token //await this.jwtService.signAsync(payload),
            };
        } catch (error) {
            this.logger.error('Error during access token generation:', error);
            throw new UnauthorizedException();
        }
    }
}

/*
    const { password, ...result } = staffDto;
    // TODO: Generate a JWT and return it here
    // instead of the user object
    console.log('Staff signed in:', result);
    return result;
*/

// Constant-time comparison, so the response time doesn't reveal how much of the password matched.
// Hashing first gives both buffers the same length, as timingSafeEqual requires.
function sameSecret(expected: string, actual: string): boolean {
    const hash = (value: string) => createHash('sha256').update(value).digest();
    return timingSafeEqual(hash(expected), hash(actual));
}
