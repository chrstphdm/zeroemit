// conformance: unordered
process N {
    cpus { null }
    memory { null }
    time { null }
    tag { null }

    input:
    val x

    output:
    path 'r.txt'

    script:
    "echo 'N cpus=${task.cpus} mem=${task.memory} time=${task.time} tag=${task.tag}' > r.txt"
}

process Z {
    cpus { 0 }
    memory { 0 }
    time 0

    input:
    val x

    output:
    path 'r.txt'

    script:
    "echo 'Z cpus=${task.cpus} mem=${task.memory} time=${task.time}' > r.txt"
}

process F {
    memory { f.size() }
    time { f.size() * 1000 }
    tag { f.name }

    input:
    path f

    output:
    path 'r.txt'

    script:
    "echo 'F mem=${task.memory} time=${task.time} tag=${task.tag}' > r.txt"
}

process T {
    tag { 42 }
    memory 1024
    time 1000

    input:
    val x

    output:
    path 'r.txt'

    script:
    "echo 'T tag=${task.tag} mem=${task.memory} time=${task.time}' > r.txt"
}

workflow {
    N(channel.of('a')).view { f -> f.text.trim() }
    Z(channel.of('a')).view { f -> f.text.trim() }
    F(channel.fromPath('data.txt')).view { f -> f.text.trim() }
    T(channel.of("a")).view { f -> f.text.trim() }
}
