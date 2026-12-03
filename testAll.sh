#!/bin/bash

arg="$1"

if [ "$arg" == "db" ] || [ "$arg" == "" ];
    then
        echo "Check postgres db connectivity; launch db init script ..."
        npx ts-node ./utils/db/base/database-init.ts
elif [ "$arg" == "api" ] || [ "$arg" == "" ];
    then
        echo "Test nestjs API endpoints ..."
        npx ts-node ./utils/db/base/database-init.ts
        npx ts-node ./utils/db/commands/insert-rows-tables-demo.ts
        npx npm run test:e2e
elif [ "$arg" == "del-all-rows" ] || [ "$arg" == "" ];
    then
        echo "Delete all rows from tables ..."
        npx ts-node utils/db/commands/delete-rows-tables-demo.ts
elif [ "$arg" == "fill-all-tables" ] || [ "$arg" == "" ];
    then
        echo "Fill all rows in tables ..."
        npx ts-node ./utils/db/base/database-init.ts        
        npx ts-node ./utils/db/commands/insert-rows-tables-demo.ts
else
    echo  "usage: $0 [api|db|del-all-rows|fill-all-tables]"
    echo "Unknown argument: $arg" "Exiting ..."
    exit 1
fi

exit 0