import { EncryptionService } from "./encryption.service";
//import '@dotenvx/dotenvx/config';

function getDecryptedValue(data: string) {
    const encryptionService : EncryptionService = new EncryptionService();
    return encryptionService.decrypt(data); 
}