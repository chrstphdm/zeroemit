// conformance: unordered
process P {
    cpus 1
    memory '1 GB'
    label 'big'

    input:
    val x

    output:
    path 'r.txt'

    script:
    "echo 'P cpus=${task.cpus} mem=${task.memory} time=${task.time} queue=${task.queue}' > r.txt"
}

process Q {
    cpus { 2 }
    label 'big'

    input:
    val x

    output:
    path 'r.txt'

    script:
    "echo 'Q cpus=${task.cpus} mem=${task.memory} time=${task.time} queue=${task.queue}' > r.txt"
}

process R {
    cpus 3

    input:
    val x

    output:
    path 'r.txt'

    script:
    "echo 'R cpus=${task.cpus} mem=${task.memory} time=${task.time} queue=${task.queue}' > r.txt"
}

workflow {
    P(channel.of('a')).view { f -> f.text.trim() }
    Q(channel.of('a')).view { f -> f.text.trim() }
    R(channel.of('a')).view { f -> f.text.trim() }
}
