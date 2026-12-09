#!/usr/bin/env bash
# Shared configured QA access for deployment and explicitly authorized content work.
# Credentials stay in process memory; callers must never enable shell tracing.
remote_host="${remote_host:-${QA_REMOTE_HOST:-ravena-prod}}"
remote_root="${remote_root:-${QA_REMOTE_ROOT:-/usr/home/b9kady/matriva-qa}}"
remote_user="${remote_user:-${QA_REMOTE_USER:-b9kady}}"
qa_service_name="${qa_service_name:-${QA_SERVICE_NAME:-nodejs_b9kady_760_D0703219126.service}}"
qa_api_entrypoint="${qa_api_entrypoint:-${QA_API_ENTRYPOINT:-apps/api/dist/server.js}}"

remote_qa_api_pid() {
  ssh "$remote_host" "
    set -eu
    pid=\$(ps -eo pid=,user=,args= | awk -v wanted_user='$remote_user' -v wanted_entry='$qa_api_entrypoint' '\$2 == wanted_user && \$4 == wanted_entry { print \$1; exit }')
    test -n \"\$pid\"
    test \"\$(readlink /proc/\$pid/cwd)\" = \"$remote_root\"
    grep -Fq \"$qa_service_name\" /proc/\$pid/cgroup
    printf '%s\\n' \"\$pid\"
  "
}

load_qa_runtime_environment() {
  old_pid="$(remote_qa_api_pid)"
  remote_env_value() {
    local key="$1"
    ssh "$remote_host" "
      set -eu
      tr '\\0' '\\n' < /proc/$old_pid/environ | awk -F= -v wanted='$key' '\$1 == wanted { sub(/^[^=]*=/, \"\", \$0); print; exit }'
    "
  }

  remote_storage_adapter="$(remote_env_value MATRIVA_STORAGE_ADAPTER)"
  if [ "$remote_storage_adapter" != "s3" ]; then
    echo "ABORT: QA host is configured with MATRIVA_STORAGE_ADAPTER=$remote_storage_adapter." >&2
    echo "Set the persistent KonsoleH service environment to MATRIVA_STORAGE_ADAPTER=s3 before deploying." >&2
    exit 1
  fi

  if [ -z "${QA_DATABASE_URL:-}" ]; then
    QA_DATABASE_URL="$(remote_env_value DATABASE_URL)"
  fi
  if [ -z "${MATRIVA_S3_ENDPOINT:-}" ]; then
    MATRIVA_S3_ENDPOINT="$(remote_env_value MATRIVA_S3_ENDPOINT)"
    MATRIVA_S3_BUCKET="$(remote_env_value MATRIVA_S3_BUCKET)"
    MATRIVA_S3_REGION="$(remote_env_value MATRIVA_S3_REGION)"
    MATRIVA_S3_ACCESS_KEY_ID="$(remote_env_value MATRIVA_S3_ACCESS_KEY_ID)"
    MATRIVA_S3_SECRET_ACCESS_KEY="$(remote_env_value MATRIVA_S3_SECRET_ACCESS_KEY)"
  fi
  export QA_DATABASE_URL MATRIVA_S3_ENDPOINT MATRIVA_S3_BUCKET MATRIVA_S3_REGION
  export MATRIVA_S3_ACCESS_KEY_ID MATRIVA_S3_SECRET_ACCESS_KEY
  export MATRIVA_ENVIRONMENT=qa
  export MATRIVA_STORAGE_ADAPTER=s3
  export DATABASE_URL="$QA_DATABASE_URL"
}
