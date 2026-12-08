params.threshold = 5
params.outdir = 'results'

process TREAT {
    tag "${tile}"
    cpus 2
    memory '1 GB'
    publishDir params.outdir, mode: 'copy'

    input:
    tuple val(tile), path(reading)

    output:
    tuple val(tile), path("${tile}.treated.json"), emit: treated
    path "${tile}.residue.json", optional: true, emit: residue

    script:
    """
    station separator --in ${reading} --out ${tile}.treated.json --residue ${tile}.residue.json
    """
}

workflow {
    tiles = channel.fromPath('map/tiles/*.json').map { f -> [f.baseName, f] }
    TREAT(tiles)
    TREAT.out.treated.view()
}
