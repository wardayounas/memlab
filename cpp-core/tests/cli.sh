#!/bin/sh
core=$1
failed=0

expect() {
    printf '%s' "$3" | "$core" >/dev/null 2>&1
    status=$?
    if [ "$status" -ne "$2" ]; then
        echo "$1: expected exit $2, got $status"
        failed=1
    fi
}

expect "valid workload" 0 '{"module":"allocation","algorithm":"first_fit","memorySize":64,"operations":[{"type":"allocate","process":"A","size":8}]}'
expect "empty input" 2 ''
expect "broken JSON" 2 '{"module":'
expect "not an object" 2 '[1,2,3]'
expect "unknown module" 2 '{"module":"disk"}'
expect "decimal size" 2 '{"module":"allocation","algorithm":"first_fit","memorySize":64.5,"operations":[]}'
expect "huge number" 2 '{"module":"allocation","algorithm":"first_fit","memorySize":18446744073709551615,"operations":[]}'

for sample in ../tests/samples/*.json; do
    expect "$sample" 0 "$(cat "$sample")"
done

[ "$failed" -eq 0 ] && echo "command line checks passed"
exit "$failed"
