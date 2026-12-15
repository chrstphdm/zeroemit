// conformance: unordered
process B {
    cpus { 2 * task.attempt }
    memory { 1.GB * task.attempt }
    time { 30.min * task.attempt }
    tag { "t${x}" }

    input:
    val x

    output:
    path 'r.txt'

    script:
    "echo 'B x=${x} cpus=${task.cpus} mem=${task.memory} time=${task.time} tag=${task.tag}' > r.txt"
}

process C {
    cpus { params.n }
    memory { task.cpus * 512.MB }

    input:
    val x

    output:
    path 'r.txt'

    script:
    "echo 'C cpus=${task.cpus} mem=${task.memory}' > r.txt"
}

workflow {
    B(channel.of('a', 'b')).view { f -> f.text.trim() }
    C(channel.of('z')).view { f -> f.text.trim() }
}
