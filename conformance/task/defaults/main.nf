// conformance: unordered
process A {
    input:
    val x

    output:
    path 'r.txt'

    script:
    "echo 'A x=${x} cpus=${task.cpus} mem=${task.memory} time=${task.time} attempt=${task.attempt} process=${task.process} index=${task.index} queue=${task.queue} tag=${task.tag} retries=${task.maxRetries}' > r.txt"
}

workflow {
    A(channel.of('a', 'b', 'c')).view { f -> f.text.trim() }
}
