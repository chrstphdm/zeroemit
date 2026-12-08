params.outdir = 'results'

process SPLIT {
    tag "${tile}"
    memory { 1.GB * task.attempt }
    publishDir "${params.outdir}/split", mode: 'copy'

    input:
    tuple val(tile), path(reading)
    each factor
    env 'ZONE'

    output:
    stdout emit: report
    path 'parts/*', optional: true, emit: parts

    script:
    """
    echo ${tile} ${factor} \$ZONE ${task.cpus}
    """
}

process SUMMARY {
    input:
    val readings

    output:
    val total

    exec:
    total = readings.sum()
    def report = file("summary.txt")
    println(report.name)
}

def scale(value, factor = 2) {
    def (low, high) = [value, value * factor]
    try {
        return Math.max(low, high) + Integer.parseInt('1')
    } catch (Exception e) {
        log.warn(e.message)
        return 0
    }
}

workflow {
    main:
    def id = java.util.UUID.randomUUID().toString()
    tiles = channel.fromPath('map/tiles/*.json').map { f -> [f.baseName, f] }
    SPLIT(tiles, channel.of(1, 2), channel.of("A"))
    SPLIT.out.report.view { r -> "${id} $r" }
    channel.of(1, 2, 3) | map { n -> n * 2 } | view
    channel.of(1, 2).tap { copy }.set { numbers }
    copy.view()
    numbers
        .multiMap { n ->
            small: n
            large: n * 10
        }
        .set { split }
    split.small.view()
    SUMMARY(numbers.collect())
    (a, b) = [1, 2]
    def names = [[name: 'A01'], [name: 'B01']]*.name
    def first = names?.first()
    println("${a + b} ${names} ${first} ${scale(3)} ${projectDir}")
    println(workflow.runName)

    onComplete:
    log.info("done")
}
