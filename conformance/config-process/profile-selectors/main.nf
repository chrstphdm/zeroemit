// conformance: unordered
process A {
    label 'x'
    label 'y'
    exec:
    println "${task.process} cpus=${task.cpus} queue=${task.queue} station=${task.ext.station} note=${task.ext.note}"
}
process B {
    label 'y'
    exec:
    println "${task.process} cpus=${task.cpus} queue=${task.queue} station=${task.ext.station} note=${task.ext.note}"
}
process ALIGN_ONE {
    exec:
    println "${task.process} cpus=${task.cpus} queue=${task.queue} station=${task.ext.station} note=${task.ext.note}"
}
process C {
    cpus 2
    queue 'dir'
    exec:
    println "${task.process} cpus=${task.cpus} queue=${task.queue} station=${task.ext.station} note=${task.ext.note}"
}
process D {
    label 'y'
    cpus 4
    queue 'dirD'
    exec:
    println "${task.process} cpus=${task.cpus} queue=${task.queue} station=${task.ext.station} note=${task.ext.note}"
}
workflow {
    A()
    B()
    ALIGN_ONE()
    C()
    D()
}
