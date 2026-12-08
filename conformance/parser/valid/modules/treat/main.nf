process TREAT {
    input:
    tuple val(tile), path(reading)

    output:
    tuple val(tile), path('out.json'), emit: treated

    script:
    """
    cp ${reading} out.json
    """
}
