#!/bin/bash
#
# usage: ./testAll.sh [--debug[=area,...]] [api|db|del-all-rows|fill-all-tables]   (default: db)
#
# --debug enables the debug output of the utils/ scripts (see utils/logging/debug.ts) for all areas,
# --debug=db only for the listed areas. It sets TEST_DEBUG, which the ts-node scripts inherit.
# It has no effect on the API server, whose output follows LOG_LEVEL / LOG_CONTEXTS.

usage() {
    echo "usage: $0 [--debug[=area,...]] [api|db|del-all-rows|fill-all-tables]"
    echo "--debug: debug output of all utils/ areas; --debug=db: only of the listed areas"
}

while [ $# -gt 0 ]; do
    case "$1" in
        --debug)
            export TEST_DEBUG=all
            shift
            ;;
        --debug=*)
            if [ -z "${1#--debug=}" ]; then
                usage
                echo "Missing area list in: $1 Exiting ..."
                exit 1
            fi
            export TEST_DEBUG="${1#--debug=}"
            shift
            ;;
        -h|--help)
            usage
            exit 0
            ;;
        *)
            break
            ;;
    esac
done

arg="$1"

if [ "$arg" == "db" ] || [ "$arg" == "" ];
    then
        echo "Check postgres db connectivity; launch db init script ..."
        npx ts-node ./utils/db/base/database-init.ts
elif [ "$arg" == "api" ];
    then
        echo "Test nestjs API endpoints ..."
        npx ts-node ./utils/db/base/database-init.ts
        npx ts-node ./utils/db/commands/insert-rows-tables-demo.ts
        npx npm run test:e2e
elif [ "$arg" == "del-all-rows" ];
    then
        echo "Delete all rows from tables ..."
        npx ts-node utils/db/commands/delete-rows-tables-demo.ts
elif [ "$arg" == "fill-all-tables" ];
    then
        echo "Fill all rows in tables ..."
        npx ts-node ./utils/db/base/database-init.ts
        npx ts-node ./utils/db/commands/insert-rows-tables-demo.ts
else
    usage
    echo "Unknown argument: $arg" "Exiting ..."
    exit 1
fi

exit 0
