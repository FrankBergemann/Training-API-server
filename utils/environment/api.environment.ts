export class ApiEnvironment {

    host: string = this.getHost();
    port: number = this.getPort();
    apiAccessToken: string = this.getApiAccessToken();

    getHost() {
        const firstChar : string | undefined = process.env.PWD?.charAt(0);
        if (firstChar) {
// The setting is for Windows if first character is a drive letter (e.g., 'C:\...'), for Linux Docker environment it is '/'
// The true condition setting ("api" in this case) must match the "service" setting in docker compose file 
            return firstChar == '/' ? 'api' : 'localhost';
        }
        return 'localhost';
    } 
    getPort(): number {
        const port = process.env.API_PORT;
        return port ? +port : 3030;
    }
    getApiAccessToken() {
        return process.env.API_ACCESS_TOKEN || '';
    }

}