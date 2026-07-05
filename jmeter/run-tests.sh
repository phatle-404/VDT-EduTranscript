#!/bin/bash
# Move to the jmeter directory
cd "$(dirname "$0")"

echo "=================================================="
echo " Starting JMeter Performance Test CLI Mode"
echo "=================================================="

# Check if jmeter command exists
if ! command -v jmeter &> /dev/null
then
    echo "ERROR: jmeter command not found. Please make sure JMeter is installed and added to PATH."
    exit 1
fi

# Clean old results
rm -f results.jtl
rm -rf dashboard-report/

# Execute load test
jmeter -n -t edutranscript_test_plan.jmx -l results.jtl -e -o dashboard-report/

echo "=================================================="
echo " Test completed! Results dashboard: jmeter/dashboard-report/index.html"
echo "=================================================="
