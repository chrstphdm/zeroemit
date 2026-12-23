process REPORT {
    errorStrategy 'retry'
    maxRetries 1
    memory { 4.GB * task.attempt }
    input:
    val id
    output:
    path 'reading.txt'
    script:
    """
    echo '${id}:${task.index}:${task.attempt}:${task.memory}' > reading.txt
    if [ ${task.attempt} -eq 1 ]; then exit 42; fi
    """
}
workflow {
    REPORT(channel.of('A01')).view { f -> f.text.trim() }
}
